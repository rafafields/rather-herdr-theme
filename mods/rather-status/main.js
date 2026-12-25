// Rather layout's status bar, at the bottom of the window: the live status of the
// Claude Code session in the focused pane (or the first agent of the shown tab):
// OPUS 5.5 │ [WORKING] 3 MIN │ CTX ▰▰▱▱▱ 20% │ 5H ▰▱▱▱▱ 25% [~] 2H 10M │ WEEK ▰▰▱▱▱ 33% [~] 2D 04H │ CACHE ▰▰▰▱▱ 42 MIN │ EFF ▰▰▱▱▱      ⁂ RATHER THEME
// Data: the snapshot claude-statusline.mjs (this folder) writes to
// ~/.cache/claude-status/<terminal>.json on every statusline refresh, plus the
// agent state herdr keeps for the pane.
// Layout options (Settings > Look): indicators, usage_warnings, life.
// Props of the status block in the layout: signature (the text). The signature
// always sits on the right; clicking it opens the layout file in the system's
// editor for .json. To its left, a Game of Life strip runs while the agent works.

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, agents, spaces, home, appHome, theme, props, exec, readTextFile, watchFolder, layoutOptions, window } from "herdr";

// Usage levels: the number turns orange above the first threshold and red above
// the second. The layout option usage_warnings picks the pair, or turns them off.
const LEVELS = { "40_65": [40, 65], "50_80": [50, 80], "60_90": [60, 90], off: null };
// The traffic light comes from the theme's palette: only for states, never decoration.
const orange = (t) => t.ansi3;
const red = (t) => t.ansi1;

// What each density shows, on top of the model and the context.
const DENSITY = {
  minimal: { state: false, limits: false, cache: false, effort: false },
  normal: { state: true, limits: true, cache: true, effort: false },
  full: { state: true, limits: true, cache: true, effort: true },
};

// The prompt cache bar empties as the cache runs out: orange under a third of
// its TTL left, red under 15 %, empty and COLD once it has expired (the next
// message then re-reads the whole context, at full price against the limits).
const CACHE_ORANGE = 0.33;
const CACHE_RED = 0.15;
const TTL_MS = { "5m": 5 * 60000, "1h": 60 * 60000 };

// Claude Code's effort levels, lowest first: the effort bar fills one slot per level.
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];

// Between brackets, with no icon: the parallelogram is only for progress bars.
const STATES = { working: "WORKING", blocked: "WAITING", done: "DONE", idle: "IDLE" };
const PULSE_MS = 1200; // [WORKING] fades and comes back

// Game of Life next to the signature, in Braille: 16 characters are a strip of
// 32×4 dots. Spaceships and soup are born on the right and travel left.
const LIFE_CHARS = 16;
const LIFE_MS = 110; // one generation
const LIFE_SEED = 11; // a run where the ships reach the left edge
// The cycle is computed in small batches after the mod loads (see init), never
// at load: Herdr interrupts a module that takes too long to evaluate, and then
// the whole bar disappears. Until it's ready the strip stays empty.
const LIFE_BATCH = 20; // generations per batch
let LIFE = null; // the cycle, once computed (shared by every instance of the bar)
let LIFE_REST = null; // the colony frozen, while the agent waits
let lifeBuild = null; // the cycle being computed

function statusDir() {
  return `${home()}/.cache/claude-status`;
}

// "2D 04H", "5H 12M", "40M": time left until a limit renews.
function until(ms) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  if (d) return `${d}D ${String(h).padStart(2, "0")}H`;
  if (h) return `${h}H ${String(m % 60).padStart(2, "0")}M`;
  return `${m}M`;
}

// "NOW", "3 MIN", "1 H 05".
function elapsed(ms) {
  const m = Math.floor(Math.max(0, ms) / 60000);
  if (m < 1) return "NOW";
  if (m < 60) return `${m} MIN`;
  return `${Math.floor(m / 60)} H ${String(m % 60).padStart(2, "0")}`;
}

// One parallelogram (the shape of ▰), drawn as SVG so it sits at cap height,
// centred with the text.
function slot(color) {
  return svg("mods/rather-status/slot-full.svg").w(11).h(8).text_color(color);
}

// The agent's state. Green is for what is finished; working is plain text that
// pulses (a native animation: it runs without repainting the mod).
function stateTag(t, s) {
  const color = s === "blocked" ? red(t) : s === "done" ? t.accent : s === "working" ? t.foreground : t.muted;
  const el = div().text_color(color).child(`[${STATES[s] ?? s.toUpperCase()}]`);
  return s === "working" ? el.loop("opacity", { from: 0.7, to: 1, period: PULSE_MS }) : el;
}

// One cycle of the Game of Life, one string per generation, computed once, in batches.
// The world is wider and taller than the strip, so ships come in from the right
// and leave on the left without hitting walls. Seeds: lightweight spaceships
// (LWSS, they move left on their own) and patches of random soup, every 14
// generations. When the seeding stops and nothing visible moves, what is left
// dissolves dot by dot: the cycle starts and ends empty, so it loops cleanly.
// lifeBuilder(seed).run(n) advances up to n generations and returns the whole
// cycle when it's finished, or null while there is more to do.
function lifeBuilder(seed) {
  const VW = LIFE_CHARS * 2, VH = 4, PADL = 8, PADR = 8, PADV = 4;
  const W = VW + PADL + PADR, H = VH + 2 * PADV;
  const BITS = [[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]];
  const LWSS = [".O..O", "O....", "O...O", "OOOO."];
  const SEED_UNTIL = 160, SEED_EVERY = 14, MAX_GENS = 240;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let g = Array.from({ length: H }, () => Array(W).fill(0));
  const draw = () => {
    let s = "";
    for (let c = 0; c < VW; c += 2) {
      let b = 0;
      for (let r = 0; r < VH; r++) for (let d = 0; d < 2; d++) if (g[PADV + r][PADL + c + d]) b |= BITS[r][d];
      s += String.fromCharCode(0x2800 + b);
    }
    return s;
  };
  const step = () => {
    const n = g.map((row) => row.slice());
    for (let r = 0; r < H; r++)
      for (let c = 0; c < W; c++) {
        let k = 0;
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr, cc = c + dc;
            if ((dr || dc) && rr >= 0 && rr < H && cc >= 0 && cc < W) k += g[rr][cc];
          }
        n[r][c] = g[r][c] ? +(k === 2 || k === 3) : +(k === 3);
      }
    for (const row of n) row[0] = row[1] = row[2] = 0; // the left margin swallows what leaves
    g = n;
  };
  const out = [draw()];
  let still = 0, i = 1, phase = "life";
  const run = (budget) => {
    for (; phase === "life" && budget > 0; i++, budget--) {
      if (i < SEED_UNTIL && i % SEED_EVERY === 1) {
        if (rand() < 0.6) {
          const ship = rand() < 0.5 ? LWSS : [...LWSS].reverse();
          const r0 = PADV + Math.floor(rand() * 2);
          ship.forEach((line, r) => [...line].forEach((ch, c) => { if (ch === "O") g[r0 + r][PADL + VW + 1 + c] = 1; }));
        } else {
          for (let r = PADV; r < PADV + VH; r++) for (let c = PADL + VW - 1; c < PADL + VW + 4; c++) if (rand() < 0.45) g[r][c] = 1;
        }
      }
      step();
      const f = draw();
      still = f === out[out.length - 1] ? still + 1 : 0;
      out.push(f);
      if (i > SEED_UNTIL && (still >= 6 || i > MAX_GENS)) phase = "dissolve";
    }
    for (; phase === "dissolve" && budget > 0; budget--) {
      const live = [];
      for (let r = PADV; r < PADV + VH; r++) for (let c = PADL; c < PADL + VW; c++) if (g[r][c]) live.push([r, c]);
      if (!live.length) {
        phase = "done";
        for (let k = 0; k < 8; k++) out.push(out[0]);
        break;
      }
      for (const [r, c] of live) if (rand() < 0.35) g[r][c] = 0;
      out.push(draw());
    }
    return phase === "done" ? out : null;
  };
  return { run };
}

// The Life strip: while the agent works, the cycle runs in muted (green would read
// as part of the signature's isotype), starting
// empty when the work started (.frames runs on a shared clock, so the list is
// rotated to put the empty generation at `since`). Waiting for you: the colony
// frozen in red. Otherwise: empty. The strip is the part of the bar that gives
// way: it shrinks from the left when the indicators need the room.
function lifeStrip(t, status, since) {
  const box = div().flex_1().min_w_0().overflow_hidden().h_full().flex().items_center().justify_end();
  const el = div().flex_none().whitespace_nowrap().text_size(13);
  if (!LIFE) return box; // still being computed
  if (status === "working") {
    const n = LIFE.length;
    const at = since ? Math.floor(since / LIFE_MS) % n : 0;
    const list = LIFE.map((_, j) => LIFE[(j - at + n) % n]);
    return box.child(el.text_color(t.muted).frames(list, LIFE_MS).child(list[Math.floor(Date.now() / LIFE_MS) % n]));
  }
  if (status === "blocked") return box.child(el.text_color(red(t)).child(LIFE_REST));
  return box.child(el.child(LIFE[0]));
}

// A row of slots: the first `full` in `color` (the accent, or the usage level's
// orange or red), the rest filled too but in the theme's low-contrast purple (border).
function bar(t, full, cells, color = t.accent) {
  const row = h_flex().gap(1).items_center();
  for (let i = 0; i < cells; i++) row.child(slot(i < full ? color : t.border));
  return row;
}

// Label in dim + value: the shape every indicator shares.
function field(t, label, value, color) {
  return h_flex()
    .gap(6)
    .items_center()
    .child(div().text_color(t.dim).child(label))
    .child(typeof value === "string" ? div().text_color(color).child(value) : value);
}

// Opens the layout file with the system's app for .json files.
function openLayoutFile() {
  const file = `${appHome()}/layouts/rather.json`;
  const windows = /^[A-Za-z]:[\\/]/.test(file);
  const run = windows ? exec("cmd", ["/c", "start", "", file.replace(/\//g, "\\")]) : exec("open", [file]).catch(() => exec("xdg-open", [file]));
  run.catch(() => {});
}

// The product signature of the rather brand: isotype, RATHER in bold and the product
// in regular. Only the isotype is green. It is drawn (Inter's asterisk, OFL) because
// JetBrains Mono has no ⁂. Any other text goes plain, without the isotype. Click to edit it.
function signature(t) {
  const p = props() ?? {};
  const text = typeof p.signature === "string" ? p.signature : "RATHER THEME";
  if (!text) return null;
  const product = /^RATHER\s+(.+)$/i.exec(text)?.[1];
  const el = h_flex()
    .id("rather-signature")
    .gap(7)
    .items_center()
    .text_size(12)
    .text_color(t.foreground)
    .cursor_pointer()
    .hover((s) => s.text_color(t.accent))
    .on_click(() => openLayoutFile());
  if (!product) return el.child(text);
  return el
    .child(svg("mods/rather-status/asterism.svg").w(12).h(11.5).flex_none().text_color(t.accent))
    .child(div().font_bold().child("RATHER"))
    .child(product.toUpperCase());
}

// The pane whose agent the bar speaks for: the focused one if it runs an agent,
// else the first agent in the shown tab.
function target() {
  const tab = spaces().find((s) => s.active)?.tabs.find((c) => c.active)?.id;
  const mine = panes().filter((p) => p.tab === tab && p.terminal && p.program?.agent);
  return mine.find((p) => p.focused) ?? mine[0] ?? null;
}

export default class RatherStatus extends View {
  init(_props, cx) {
    this.snap = {}; // terminal -> snapshot
    this.asked = new Set(); // terminals already read at least once
    // The Life cycle, a batch per tick so no single step runs long.
    if (!LIFE) {
      lifeBuild ??= lifeBuilder(LIFE_SEED);
      cx.spawn(async (cx) => {
        while (!LIFE) {
          const done = lifeBuild.run(LIFE_BATCH);
          if (done) {
            LIFE = done;
            LIFE_REST = LIFE[Math.floor(LIFE.length / 3)];
            lifeBuild = null;
            break;
          }
          await new Promise((resolve) => cx.timer.after(16, () => resolve()));
        }
        cx.notify();
      });
    }
    cx.spawn(async (cx) => {
      for (;;) {
        await this.reload();
        cx.notify();
        try {
          await watchFolder(statusDir());
        } catch {
          // The folder doesn't exist yet (no Claude session has run): look again later.
          await new Promise((resolve) => cx.timer.after(5000, () => resolve()));
        }
      }
    });
    // A data clock, not an animation: elapsed times and countdowns move by the
    // minute, so repaint every 30 s, and not while the window is hidden.
    cx.spawn(async (cx) => {
      for (;;) {
        await new Promise((resolve) => cx.timer.after(30000, () => resolve()));
        if (window()?.visible !== false) cx.notify();
      }
    });
  }

  async read(terminal) {
    if (!/^[\w-]+$/.test(terminal)) return;
    this.asked.add(terminal);
    try {
      this.snap[terminal] = JSON.parse(await readTextFile(`${statusDir()}/${terminal}.json`));
    } catch {
      delete this.snap[terminal];
    }
  }

  async reload() {
    for (const p of panes()) if (p.terminal && p.program?.agent) await this.read(p.terminal);
  }

  render(cx) {
    const t = theme();
    const opts = layoutOptions();
    const p = target();
    // A pane we haven't read yet (an agent started after the last change): read it now.
    if (p && !this.asked.has(p.terminal)) {
      const terminal = p.terminal;
      this.asked.add(terminal);
      cx.spawn(async (cx) => {
        await this.read(terminal);
        cx.notify();
      });
    }
    const j = p ? this.snap[p.terminal] : null;
    const show = DENSITY[opts.indicators] ?? DENSITY.normal;
    const lv = opts.usage_warnings in LEVELS ? LEVELS[opts.usage_warnings] : LEVELS["40_65"];
    const level = (pct) => (!lv ? t.accent : pct > lv[1] ? red(t) : pct > lv[0] ? orange(t) : t.accent);
    // Green stays in the slots: a figure is plain text until it is a warning.
    const figure = (color) => (color === t.accent ? t.foreground : color);
    const now = Date.now();

    const parts = [];
    if (j?.model?.display_name) parts.push(div().text_color(t.muted).child(j.model.display_name.toUpperCase()));
    if (p && show.state && p.status) {
      const since = agents().find((a) => a.pane === p.pane)?.since;
      const st = h_flex().gap(6).items_center().child(stateTag(t, p.status));
      if (since) st.child(div().text_color(t.dim).child(elapsed(now - since)));
      parts.push(st);
    }
    const ctx = j?.context_window?.used_percentage;
    if (ctx != null) {
      const pct = Math.round(ctx);
      const cells = 5;
      const full = Math.max(0, Math.min(cells, Math.round((pct / 100) * cells)));
      parts.push(
        h_flex()
          .gap(6)
          .items_center()
          .child(div().text_color(t.dim).child("CTX"))
          .child(bar(t, full, cells, level(pct)))
          .child(div().text_color(figure(level(pct))).child(`${pct}%`)),
      );
    }
    // The usage limits: the 5-hour window, then the week. Each with its bar, its
    // percentage in the warning colour and when it renews (resets_at, epoch seconds).
    const limit = (label, l) => {
      if (l?.used_percentage == null) return;
      const pct = Math.round(l.used_percentage);
      const w = h_flex()
        .gap(6)
        .items_center()
        .child(div().text_color(t.dim).child(label))
        .child(bar(t, Math.max(0, Math.min(5, Math.round((pct / 100) * 5))), 5, level(pct)))
        .child(div().text_color(figure(level(pct))).child(`${pct}%`));
      if (l.resets_at) w.child(div().text_color(t.dim).child(`[~] ${until(l.resets_at * 1000 - now)}`));
      parts.push(w);
    };
    if (show.limits) {
      limit("5H", j?.rate_limits?.five_hour);
      limit("WEEK", j?.rate_limits?.seven_day);
    }
    const cache = j?.prompt_cache;
    if (cache && show.cache) {
      const left = (cache.expires_at ?? 0) * 1000 - now;
      const ttl = TTL_MS[cache.ttl] ?? TTL_MS["1h"];
      const w = h_flex().gap(6).items_center().child(div().text_color(t.dim).child("CACHE"));
      if (cache.warm && left > 0) {
        const frac = Math.min(1, left / ttl);
        const color = frac < CACHE_RED ? red(t) : frac < CACHE_ORANGE ? orange(t) : t.accent;
        w.child(bar(t, Math.max(1, Math.round(frac * 5)), 5, color)).child(div().text_color(figure(color)).child(elapsed(left) === "NOW" ? "<1 MIN" : elapsed(left)));
      } else {
        w.child(bar(t, 0, 5)).child(div().text_color(red(t)).child("COLD"));
      }
      parts.push(w);
    }
    const effort = j?.effort?.level;
    if (effort && show.effort) {
      const n = EFFORTS.indexOf(effort);
      parts.push(field(t, "EFF", n >= 0 ? bar(t, n + 1, EFFORTS.length) : effort.toUpperCase(), t.muted));
    }

    // Indicators | Life strip (takes the free room, gives it back first) | signature.
    const row = h_flex().size_full().px(12).gap(10).items_center().text_size(12);
    const sep = () => div().flex_none().text_color(t.border).child("│");
    parts.forEach((el, i) => {
      if (i) row.child(sep());
      row.child(el.flex_none());
    });
    const since = p ? agents().find((a) => a.pane === p.pane)?.since : null;
    row.child(opts.life !== false ? lifeStrip(t, p?.status, since) : div().flex_1());
    const sig = signature(t);
    if (sig) row.child(sep()).child(sig.flex_none());
    return row;
  }
}
