--- @since 26.8.15
-- rather-git: colorea los nombres de archivos y carpetas con su estado en git.
-- Basado en git.yazi (yazi-rs/plugins, MIT, rev. 67cefda): misma lectura de `git status`,
-- pero en vez de un símbolo en la linemode cambia el color del nombre (Entity:style).

local WINDOWS = ya.target_family() == "windows"

-- The code of supported git status,
-- also used to determine which status to show for directories when they contain different statuses
-- see `bubble_up`
---@enum CODES
local CODES = {
	unknown = 100, -- status cannot/not yet determined
	excluded = 99, -- ignored directory
	ignored = 7, -- ignored file
	untracked = 6,
	unstaged = 5,
	staged = 4,
	added = 3,
	deleted = 2,
	updated = 1,
	clean = 0,
}

local PATTERNS = {
	{ "!$", CODES.ignored },
	{ "?$", CODES.untracked },
	{ ".[MT]", CODES.unstaged },
	{ "[MT] ", CODES.staged },
	{ "[AC]", CODES.added },
	{ "D", CODES.deleted },
	{ "U", CODES.updated },
	{ "[AD][AD]", CODES.updated },
}

-- Colores del nombre: el semáforo de la columna de spaces de herdr (mods/rather-side/spaces.js).
-- Nuevo en verde, modificado en naranja, carpeta con algo borrado en rojo, sin cambios en blanco.
-- Se pisan en el flavor con [git] clean / new / changed / deleted / ignored.
local function theme()
	local t = th.git or {}
	local new = t.new or ui.Style():fg("#47ea92")
	local changed = t.changed or ui.Style():fg("#ff9f1c")
	return {
		[CODES.ignored] = t.ignored or ui.Style():fg("#7e9c86"),
		[CODES.untracked] = new,
		[CODES.added] = new,
		[CODES.unstaged] = changed,
		[CODES.staged] = changed,
		[CODES.updated] = changed,
		[CODES.deleted] = t.deleted or ui.Style():fg("#ff3b3b"),
		[CODES.clean] = t.clean or ui.Style():fg("#eaeaea"),
	}
end

-- Qué color gana en una carpeta con cambios de varios tipos, como en spaces:
-- borrado > modificado > nuevo.
local RANK = {
	[CODES.deleted] = 3,
	[CODES.unstaged] = 2,
	[CODES.staged] = 2,
	[CODES.updated] = 2,
	[CODES.untracked] = 1,
	[CODES.added] = 1,
}
local function rank(code) return RANK[code] or 0 end

---@param line string
---@return CODES, string
local function match(line)
	local signs = line:sub(1, 2)
	for _, p in ipairs(PATTERNS) do
		local path, pattern, code = nil, p[1], p[2]
		if signs:find(pattern) then
			path = line:sub(4, 4) == '"' and line:sub(5, -2) or line:sub(4)
			path = WINDOWS and path:gsub("/", "\\") or path
		end
		if not path then
		elseif path:find("[/\\]$") then
			-- Mark the ignored directory as `excluded`, so we can process it further within `propagate_down`
			return code == CODES.ignored and CODES.excluded or code, path:sub(1, -2)
		else
			return code, path
		end
		---@diagnostic disable-next-line: missing-return
	end
end

---@param cwd Url
---@return string?
local function root(cwd)
	local is_worktree = function(url)
		local file, head = io.open(tostring(url)), nil
		if file then
			head = file:read(8)
			file:close()
		end
		return head == "gitdir: "
	end

	repeat
		local next = cwd:join(".git")
		local stat = fs.cha(next)
		if stat and (stat.is_dir or is_worktree(next)) then
			return tostring(cwd)
		end
		cwd = cwd.parent
	until not cwd
end

---@type UnstableFetcher
local function retry(job)
	return ya.co(function()
		for _, file in ipairs(job.files) do
			coroutine.yield(file, { retry = true })
		end
	end)
end

---@param changed Changes
---@return Changes
local function bubble_up(changed)
	local new, empty = {}, Url("")
	for path, code in pairs(changed) do
		if code ~= CODES.ignored then
			local url = Url(path).parent
			while url and url ~= empty do
				local s = tostring(url)
				new[s] = rank(new[s] or CODES.clean) >= rank(code) and new[s] or code
				url = url.parent
			end
		end
	end
	return new
end

---@param excluded string[]
---@param cwd Url
---@param repo Url
---@return Changes
local function propagate_down(excluded, cwd, repo)
	local new, rel = {}, cwd:strip_prefix(repo)
	for _, path in ipairs(excluded) do
		if rel:starts_with(path) then
			-- If `cwd` is a subdirectory of an excluded directory, also mark it as `excluded`
			new[tostring(cwd)] = CODES.excluded
		elseif cwd == repo:join(path).parent then
			-- If `path` is a direct subdirectory of `cwd`, mark it as `ignored`
			new[path] = CODES.ignored
		else
			-- Skipping, we only care about `cwd` itself and its direct subdirectories for maximum performance
		end
	end
	return new
end

---@param cwd string
---@param repo string
---@param changed Changes
local add = ya.sync(function(st, cwd, repo, changed)
	---@cast st State

	st.dirs[cwd] = repo
	st.repos[repo] = st.repos[repo] or {}
	for path, code in pairs(changed) do
		if code == CODES.clean then
			st.repos[repo][path] = nil
		elseif code == CODES.excluded then
			-- Mark the directory with a special value `excluded` so that it can be distinguished during UI rendering
			st.dirs[path] = CODES.excluded
		else
			st.repos[repo][path] = code
		end
	end
	ui.render()
end)

---@param cwd string
local remove = ya.sync(function(st, cwd)
	---@cast st State

	local repo = st.dirs[cwd]
	if not repo then
		return
	end

	ui.render()
	st.dirs[cwd] = nil
	if not st.repos[repo] then
		return
	end

	for _, r in pairs(st.dirs) do
		if r == repo then
			return
		end
	end
	st.repos[repo] = nil
end)

---@param st State
local function setup(st)
	st.dirs = {}
	st.repos = {}

	local styles = theme()
	ps.sub("theme", function()
		styles = theme()
	end)

	-- Pinta el nombre de cada archivo y carpeta según su estado en git.
	-- Fuera de un repo, o mientras git aún no ha respondido, se queda el color del tema.
	-- El elemento bajo el cursor conserva el estilo del indicador.
	local base = Entity.style
	function Entity:style()
		local s = base(self)
		local f = self._file
		if f.is_hovered then
			return s
		end

		local url = f.url
		local repo = st.dirs[tostring(url.base or url.parent)]
		if not repo then
			return s
		end

		local code
		if repo == CODES.excluded then
			code = CODES.ignored
		else
			code = st.repos[repo][tostring(url):sub(#repo + 2)] or CODES.clean
		end
		return styles[code] and s:patch(styles[code]) or s
	end
end

---@type UnstableFetcher
local function fetch(_, job)
	local cwd = job.files[1].url.base or job.files[1].url.parent
	local repo = root(cwd)
	if not repo then
		remove(tostring(cwd))
		return require("noop"):fetch(job)
	end

	local paths = {}
	for _, file in ipairs(job.files) do
		paths[#paths + 1] = tostring(file.url)
	end

	-- stylua: ignore
	local output, err = Command("git")
		:cwd(tostring(cwd))
		:arg({ "--no-optional-locks", "-c", "core.quotePath=", "status", "--porcelain", "-unormal", "--no-renames", "--ignored=matching" })
		:arg(paths)
		:output()
	if not output then
		ya.err("Cannot spawn `git` command, error: " .. err)
		return require("noop"):fetch(job)
	end

	local changed, excluded = {}, {}
	for line in output.stdout:gmatch("[^\r\n]+") do
		local code, path = match(line)
		if code == CODES.excluded then
			excluded[#excluded + 1] = path
		else
			changed[path] = code
		end
	end

	if job.files[1].cha.is_dir then
		ya.dict_merge(changed, bubble_up(changed))
	end
	ya.dict_merge(changed, propagate_down(excluded, cwd, Url(repo)))

	-- Reset the status of any files that don't appear in the output of `git status` to `clean`,
	-- so that cleaning up outdated statuses from `st.repos`
	for _, path in ipairs(paths) do
		local s = path:sub(#repo + 2)
		changed[s] = changed[s] or CODES.clean
	end

	add(tostring(cwd), repo, changed)

	return retry(job)
end

return { setup = setup, fetch = fetch }
