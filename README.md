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
| `mods/rather-status/` | Barra de estado: modelo, contexto, límites de 5 h y semana, caché, effort. Incluye la statusline de Claude Code (`claude-statusline.mjs`, requiere Node) | `~/.config/herdr-app/mods/` |
| `rather.yazi/` | Flavor de yazi | `ya pkg add rafafields/rather-herdr-theme:rather` |
| `rather-git.yazi/` | Plugin de yazi: semáforo de git en los nombres | `ya pkg add rafafields/rather-herdr-theme:rather-git` |
| `micro/rather.micro` | Colorscheme de micro | `~/.config/micro/colorschemes/` |

Lo personal no está aquí: `settings.json` de herdr, `keys.json` y la config de yazi y micro (`yazi.toml`, `init.lua`, `theme.toml`, `settings.json`).

## Colores

Los de la marca rather, los mismos en herdr, yazi y micro.

| Color | Uso |
|---|---|
| `#0d0a14` | Fondo |
| `#eaeaea` | Texto |
| `#a3bfab` | Texto secundario |
| `#7e9c86` | Anotaciones, comentarios y archivos ignorados |
| `#2a2140` | Bordes y barras vacías |
| `#47ea92` | Acento: foco, cursor, lo activo y lo nuevo |
| `#ff9f1c` | Avisos y archivos modificados |
| `#ff3b3b` | Errores, bloqueos y borrados |
| `#ffc266` | Cadenas de código, imágenes y archivos seleccionados |

El ámbar `#ffc266` no es de la marca. Está para que el naranja signifique siempre aviso o cambio, y no aparezca en cada cadena de código.

El naranja y el rojo solo dicen estados. Por eso no están entre los colores que se pueden dar a un space, y tampoco el verde, que ahí significa archivo nuevo: quedan menta, turquesa, púrpura, gris y blanco.

La paleta ANSI, para los programas que usan los colores del terminal:

| | Normal | Claro |
|---|---|---|
| Negro | 0 `#0d0a14` | 8 `#3a3052` |
| Rojo | 1 `#ff3b3b` | 9 `#ff7a7a` |
| Verde | 2 `#47ea92` | 10 `#8af5bb` |
| Amarillo | 3 `#ff9f1c` | 11 `#ffc266` |
| Azul | 4 `#2fc4c9` | 12 `#47ea92` |
| Magenta | 5 `#c38bff` | 13 `#d9b3ff` |
| Cian | 6 `#9dffe0` | 14 `#c8fff0` |
| Blanco | 7 `#a3bfab` | 15 `#ffffff` |

- **El 8 es un púrpura oscuro**, no un gris: Claude Code lo usa de fondo en los mensajes, y con un tono más claro el texto no se lee.
- **El 7 es el texto secundario**, no el blanco. El texto normal es el color por defecto del terminal.
- **No hay azul**: el 4 es turquesa y el 12, el acento. git-graph pinta `main` con el 12.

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
- `mods/rather-status/asterism.svg`: el isotipo de rather, compuesto con el asterisco de [Inter](https://github.com/rsms/inter) (SIL Open Font License 1.1, en `LICENSES/Inter-OFL.txt`).
