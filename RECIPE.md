# Rather

Una ventana de herdr oscura y translúcida, en verde `#47ea92` sobre púrpura casi negro, con esquinas rectas. A la izquierda, una columna de spaces que enseña el estado de git de cada proyecto. Arriba, las tabs. Abajo, una barra de estado con lo que hace la sesión de Claude Code del panel activo: modelo, estado, contexto, límites de uso, caché y effort, y la firma `⁂ RATHER THEME` a la derecha.

![Rather](preview.png)

## Lo que se ve

**Ventana.** Sin barra de título (`titlebar: none`), con desenfoque del escritorio (`window_blur: true`). Fondo de la ventana `#08060e80`, márgenes de 6 px y 8 px entre bloques. Colores del layout: `background #0d0a14b3`, `canvas #00000000`, `chrome #0b081299` y `surface #120e1ca6`. Terminales con opacidad 0.85, en JetBrainsMono NFM de 15 px; la interfaz usa la misma fuente.

**Tema `rather`** (`themes/rather.json`): fondo `#0d0a14`, texto `#eaeaea`, cursor y acento `#47ea92`, selección `#21563f`. Interfaz: `surface #120e1c`, `canvas #08060e`, `chrome #0b0812`, `popover #161122`, `raised #1c1629`, `border #2a2140`, `muted #a3bfab`, `dim #7e9c86`, `hover #47ea9214`, `selected #47ea9226`; texto sobre el acento `#03120a`. Estados de agente: `working #eaeaea`, `blocked #ff3b3b`, `done #47ea92`, `idle #5f7867`. ANSI sin azules: el azul es turquesa (`#2fc4c9`) y el cian, menta (`#9dffe0`). El amarillo es el naranja de los avisos (`#ff9f1c`).

De izquierda a derecha y de arriba abajo:

1. **Columna de spaces** (`rather-side`), 240 px (entre 44 y 480), fondo `#120e1ca6` y borde de 1 px en `border`.
   - Cabecera `SPACES` de 11.5 px en `dim`, con un botón `+` para crear un space.
   - Una fila de 30 px por space: un cuadrado de 9 px con el color del space (menta, turquesa, púrpura, gris o blanco; nunca los del semáforo), el nombre (en `foreground` si es el que se ve, en `muted` si no) y, a la derecha, en 11.5 px y `dim`, lo que tiene de raro su git. Primero el repo y la rama, separados por `/`; se omiten `main` y `master`, y también lo que ya diga el nombre. Después `↑N` y `↓N` (ahead y behind) y los cambios sin commitear: `+N` nuevos en `#47ea92`, `~N` modificados en `#ff9f1c` y `−N` borrados en `#ff3b3b`.
   - El space que se ve lleva fondo `selected` y un borde izquierdo de 2 px en el acento. Al pasar el ratón por los demás, fondo `hover`.
   - Por debajo de 160 px de ancho, la columna pasa a modo rail: celdas de 32 px con el cuadrado de color de 12 px; a la derecha, un cuadrado de 5 px en el color del estado si el space tiene un agente bloqueado o terminado; y arriba a la izquierda, otro con el color del cambio más grave.
   - Las worktrees cuelgan de su checkout, con un icono de rama. Si hay más de una máquina, los spaces se agrupan por máquina.
2. **Barra superior** (`rather-bar`), 38 px; sirve para arrastrar la ventana.
   - Las tabs van en una bandeja de fondo `chrome`. Cada una mide como mucho 260 px y lleva la pieza del programa (26 px, con su icono y un cuadrado de 11 px en el color del estado del agente, salvo en `idle`), el nombre y la carpeta en `dim` (`~` si es el home).
   - La tab activa lleva fondo `selected` y borde izquierdo de 2 px en el acento.
   - A la derecha: la paleta de comandos, `+` para una tab nueva y, en Windows y Linux, los botones de la ventana: cuadrados de 24 px en `raised` que pasan a `border` al pasar el ratón.
3. **Paneles.** Fondo `#120e1ca6`, borde de 1 px en `border`, foco de 1 px en el acento, radio 0 y 8 px entre paneles. Tienen marco aunque haya uno solo (`lone: true`).
   - Cabecera de 38 px (`rather-pane`): el icono del programa, el título en seminegrita (`foreground` en el panel activo, `muted` en los demás) y cuatro botones en `dim`: dividir a la derecha, dividir abajo, zoom y cerrar. No enseña la carpeta.
4. **Barra de estado** (`rather-status`), 24 px, texto de 12 px.
   - A la izquierda, los indicadores separados por `│` en `border`:
     - el modelo en mayúsculas y en `muted` (`OPUS 5.5`);
     - el estado del agente entre corchetes, sin icono (`[IDLE]`, `[WORKING]`, `[WAITING]`, `[DONE]`), y el tiempo en ese estado en `dim` (`NOW`, `3 MIN`, `1 H 05`);
     - `CTX`, `5H` y `WEEK`, cada uno con una barra de 5 rombos y su porcentaje; `5H` y `WEEK` dicen además cuándo se renuevan (`[~] 3H 22M`, `[~] 2D 04H`);
     - `CACHE`, con una barra que se vacía mientras caduca la caché y los minutos que le quedan, o `COLD` en rojo si ya ha caducado;
     - `EFF`, con un rombo por nivel de effort (de `low` a `max`).
   - Los rombos son paralelogramos SVG de 11×8 px: los llenos van en el acento (o en el color del aviso) y el resto, en `border`. Solo se usan en barras. Las cifras van en `foreground`, y en el color del aviso cuando lo hay.
   - En medio, una tira de 16 caracteres Braille con un Juego de la vida.
   - A la derecha, la firma: `⁂ RATHER THEME` a 12 px, tras un separador `│`. El asterismo es un SVG en el acento; `RATHER` va en negrita y `THEME` en regular, los dos en `foreground`.

## Cómo se comporta

- **El agente del que habla la barra**: el del panel activo, si tiene uno; si no, el primero de la tab.
  - `idle`: `[IDLE]` en `muted`.
  - `working`: `[WORKING]` en `foreground`, latiendo entre el 70 % y el 100 % de opacidad cada 1.2 s. La tira de vida se mueve, en `muted`: naves y sopa que nacen a la derecha y cruzan hacia la izquierda, una generación cada 110 ms, empezando vacía cuando empieza el trabajo.
  - `blocked`: `[WAITING]` en `#ff3b3b`; la colonia se queda quieta, en rojo.
  - `done`: `[DONE]` en el acento.
- **Avisos de uso**: `CTX`, `5H` y `WEEK` pasan a naranja `#ff9f1c` y luego a rojo `#ff3b3b` según la opción «Usage warnings»: 40/65 % (por defecto), 50/80 %, 60/90 % o desactivados.
- **Caché**: naranja cuando le queda menos de un tercio del TTL (5 min o 1 h), rojo por debajo del 15 % y vacía, con `COLD`, al caducar.
- **La firma**: el texto se pone en el acento al pasar el ratón; un clic abre `layouts/rather.json` con la aplicación del sistema para `.json`. El texto sale del prop `signature` del bloque de estado; una cadena vacía la oculta. El asterismo y la negrita solo salen si el texto empieza por `RATHER` y sigue con otra palabra; cualquier otro texto va en regular.
- **Spaces**: clic para cambiar, clic derecho para su menú (renombrar, cerrar, color, worktrees) y arrastrar para reordenar; mientras se arrastra, una línea de 2 px en el acento marca dónde caerá.
- **Git**: se vuelve a leer al acabar un turno del agente o un comando en ese space, con cada commit (se vigila `.git`) y cada 60 s con la ventana delante, con 6 sitios a la vez como máximo.
- **Tabs**: clic para cambiar y clic derecho para su menú.
- **Cabecera de panel**: un clic enfoca el panel.
- **Opciones en Ajustes › Look**:
  - «Status bar»: enseña u oculta la barra.
  - «Indicators»: Minimal (modelo y contexto), Normal (por defecto: además estado, límites y caché) o Full (además effort).
  - «Usage warnings»: los umbrales de arriba.
  - «Game of Life»: activa o desactiva la tira de vida.
  - «Inactive panes»: Normal, Dimmed (velo de 0.3) o Faded (0.55).
- **Cuando falta espacio**: la tira de vida es lo primero que cede, encogiéndose desde la izquierda.

## Construido con

- **Árbol del layout** (`layouts/rather.json`, clonado de `terminals`): una columna `root` que contiene:
  - la fila `body`, con un divisor de 1 px transparente que se pone en el acento al pasar el ratón y al arrastrarlo, y dentro:
    - la columna `sidebar`, con el bloque `spaces` = mod `rather-side`, props `{ "part": "spaces" }`;
    - la columna `work`, con el bloque `tabs` (38 px, `window_drag: true`) = mod `rather-bar` y el bloque `main` = `{ "tab": "active" }`, cuya cabecera de panel es el mod `rather-pane` (38 px);
  - el bloque `status` (24 px) = mod `rather-status`, props `{ "signature": "RATHER THEME" }`.
- **Opciones del layout**: `status_bar` (oculta `status`), `indicators`, `usage_warnings`, `life` e `inactive_panes` (pone `veil` al panel de `main`).
- **Mods**:
  - `rather-side` parte de `sheet-side` (herdr 0.1.20). Solo se usa su parte `spaces`; los cambios sin commitear salen de `git --no-optional-locks status --porcelain -z --untracked-files=all`.
  - `rather-bar` parte de `terminals-bar` (0.1.18).
  - `rather-pane` parte de `terminals-pane` (0.1.18).
  - `rather-status` es propio. Usa `panes()`, `agents()`, `spaces()`, `theme()`, `props()`, `layoutOptions()`, `watchFolder()`, `readTextFile()` y `exec()`; repinta cada 30 s para los relojes y anima con `.loop()` y `.frames()`, que son animaciones nativas.
- **Mods de herdr que usa**: `menu` (menú de tab), los iconos de `mods/pane/` (botones de la cabecera) y `mods/workspace-chrome/branch.svg` (worktrees).
- **Comandos de herdr**: `tab.select`, `tab.new`, `app.palette`, `window.minimize`, `window.maximize`, `window.close`, `pane.split`, `pane.zoom`, `pane.close`, `pane.focus`, `space.new`, `space.select` y `space.move`.
- **Datos de Claude Code**: `mods/rather-status/claude-statusline.mjs` es la statusline de Claude Code (`statusLine` en `~/.claude/settings.json`, con Node). Dentro de herdr no imprime nada: guarda el JSON que manda Claude, más `written_at`, en `~/.cache/claude-status/<HC_TERMINAL_ID>.json`, y la barra vigila esa carpeta. Fuera de herdr imprime una línea corta.
- **Programas**: `git` y `node`.
- **Arte**: `slot-full.svg` (los rombos), `asterism.svg` (el isotipo, con el asterisco de Inter, OFL) y los iconos SVG de `rather-bar`.

## Ojo con

- **El Juego de la vida** se calcula a ráfagas de 20 generaciones después de cargar el mod, nunca al evaluarlo. herdr interrumpe un módulo que tarda demasiado en evaluarse, y entonces desaparece la barra entera.
- **`git status` sin `--no-optional-locks`** reescribe `.git/index`. Como la columna vigila `.git`, se refrescaría en bucle.
- **Los archivos de tema solo admiten `#rrggbb`.** La transparencia va en el layout: colores con alfa, el fondo del panel y `terminal_opacity`.
- **Al clonar un layout se copian los grises del original**, en `colors` y en los bordes del panel, y pisan el tema: hay que quitarlos.
- **Claude Code solo admite una `statusLine`**: instalar esta sustituye la que hubiera.
- **En Windows**, renombrar el snapshot falla mientras herdr lo lee. La statusline lo reintenta tres veces y luego escribe encima.
- **Fuera de Claude Code**, la barra solo enseña el estado que herdr conoce del agente. Sin snapshot no hay modelo, contexto ni límites.
- **JetBrainsMono NFM** tiene que estar instalada.
- **macOS, sin probar**: los botones de la ventana (`traffic_lights` en 16, 18) caen encima de `SPACES`, y `rather-bar` deja 72 px a la izquierda para ellos. El desenfoque solo se puede comprobar a ojo: `herdr-app shot` no lo captura.

## Hecho cuando

- `herdr-app check` pasa en `rather-bar`, `rather-pane`, `rather-side` y `rather-status`, y `layout.switch {"name":"rather"}` deja `herdr-app status` sin errores.
- La ventana es translúcida, con esquinas rectas y un borde de 1 px en el acento alrededor del panel activo.
- En un repo con un archivo nuevo, uno modificado y uno borrado, su space enseña `+1 ~1 −1` en verde, naranja y rojo. En modo rail, el cuadrado pequeño sale rojo.
- Con Claude Code trabajando en el panel activo, la barra enseña el modelo, `[WORKING]` latiendo, `CTX`, `5H`, `WEEK` y `CACHE` con sus barras, y la tira de vida en movimiento. Cuando Claude pide permiso, el estado pasa a `[WAITING]` en rojo y la colonia se para.
- «Indicators: Minimal» deja solo el modelo y `CTX`; «Full» añade `EFF`.
- Un clic en `⁂ RATHER THEME` abre `layouts/rather.json`.
