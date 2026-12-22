# rather-git.yazi

Colorea el nombre de cada archivo y carpeta de [yazi](https://yazi-rs.github.io) según su estado en git, con el semáforo de la columna de spaces del rather theme de herdr:

| Estado | Color |
|---|---|
| Sin cambios | blanco |
| Nuevo (sin seguimiento o añadido) | verde |
| Modificado | naranja |
| Carpeta con algo borrado | rojo |
| Ignorado | apagado |

Una carpeta toma el color de lo más grave que contenga: borrado, luego modificado, luego nuevo. Fuera de un repo, los nombres usan los colores normales del tema.

Basado en [git.yazi](https://github.com/yazi-rs/plugins/tree/main/git.yazi) (MIT, rev. `67cefda`): misma lectura de `git status`, pero en lugar de un símbolo en la linemode cambia el color del nombre.

## Instalación

```sh
ya pkg add rafafields/rather-herdr-theme:rather-git
```

En `init.lua`:

```lua
require("rather-git"):setup()
```

En `yazi.toml`:

```toml
[[plugin.prepend_fetchers]]
url   = "*"
run   = "rather-git"
group = "git"

[[plugin.prepend_fetchers]]
url   = "*/"
run   = "rather-git"
group = "git"
```

## Colores

Los pone el flavor `rather`. Con otro flavor o tema, en `theme.toml` / `flavor.toml`:

```toml
[git]
clean   = { fg = "#d4f5dc" }
new     = { fg = "#39ff14" }
changed = { fg = "#ff9f1c" }
deleted = { fg = "#ff3b3b" }
ignored = { fg = "#5d8a6a" }
```
