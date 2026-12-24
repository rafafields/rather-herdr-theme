# rather herdr theme

Mi herdr y las herramientas que uso dentro de él, con la misma paleta: los colores de la marca rather, verde `#47ea92` sobre púrpura casi negro.

![rather](preview.png)

Cómo está hecho el layout de herdr, pieza a pieza: [`RECIPE.md`](RECIPE.md).

## Qué hay

| Ruta | Qué es | Va en |
|---|---|---|
| `themes/rather.json` | Tema de herdr: colores de la ventana y paleta ANSI | `~/.config/herdr-app/themes/` |
| `layouts/rather.json` | Layout de herdr: la ventana entera, con sus opciones en Ajustes › Look | `~/.config/herdr-app/layouts/` |
| `mods/rather-bar/` | Barra superior: tabs y botones de ventana | `~/.config/herdr-app/mods/` |
| `mods/rather-side/` | Columna de spaces: ramas, ahead/behind y semáforo de cambios sin commitear | `~/.config/herdr-app/mods/` |
| `mods/rather-pane/` | Cabecera de cada panel | `~/.config/herdr-app/mods/` |
| `mods/rather-status/` | Barra de estado: modelo, contexto, límites de 5 h y semana, caché, effort. Incluye la statusline de Claude Code (`claude-statusline.mjs`, requiere Node) y la fuente Dela Gothic One (OFL) | `~/.config/herdr-app/mods/` |
| `rather.yazi/` | Flavor de yazi | `ya pkg add rafafields/rather-herdr-theme:rather` |
| `rather-git.yazi/` | Plugin de yazi: semáforo de git en los nombres | `ya pkg add rafafields/rather-herdr-theme:rather-git` |
| `micro/rather.micro` | Colorscheme de micro | `~/.config/micro/colorschemes/` |

Lo personal no está aquí: `settings.json` de herdr, `keys.json` y la config de yazi y micro (`yazi.toml`, `init.lua`, `theme.toml`, `settings.json`).

## En mi máquina

La config apunta al repo, así que lo que se edita aquí se ve en vivo:

```powershell
.\scripts\link.ps1          # enlaza (lo que hubiera se guarda en ~/.config/rather-theme-backups/)
.\scripts\link.ps1 -Check   # comprueba que todo sigue enlazado
```

Las carpetas van con junction. `themes/rather.json` y `layouts/rather.json` van con hardlink, porque Windows no deja crear enlaces simbólicos sin el modo desarrollador. Un hardlink se rompe si git o herdr reescriben el archivo: tras un `git pull`, o si herdr guarda el layout, pasa `-Check` y vuelve a enlazar.

## Statusline de Claude Code

En `~/.claude/settings.json`:

```json
"statusLine": { "type": "command", "command": "node \"<home>/.config/herdr-app/mods/rather-status/claude-statusline.mjs\"" }
```

## Origen y licencias

Lo propio de este repo va con licencia MIT (`LICENSE`). Las excepciones son estas:

- `mods/rather-bar`, `mods/rather-pane` y `mods/rather-side` parten de los mods `terminals-bar`, `terminals-pane` y `sheet-side` que trae [herdr](https://herdr.dev) (Apache 2.0, en `LICENSES/herdr-Apache-2.0.txt`). Están modificados: colores del tema, esquinas rectas, la cabecera sin carpeta, y en la columna de spaces las ramas, el ahead/behind y el semáforo de cambios.
- `rather-git.yazi` parte de [git.yazi](https://github.com/yazi-rs/plugins/tree/main/git.yazi) (MIT, licencia en su carpeta).
- `mods/rather-status/fonts/DelaGothicOne-Regular.ttf`: SIL Open Font License, en `fonts/OFL.txt`.
