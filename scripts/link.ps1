# Enlaza la config de esta máquina con el repo, para editar en el repo y verlo en vivo.
#   .\scripts\link.ps1          enlaza (lo que hubiera se guarda en ~/.config/rather-theme-backups/<fecha>)
#   .\scripts\link.ps1 -Check   solo comprueba que todo sigue enlazado
# Carpetas: junction. Archivos sueltos: enlace simbólico si Windows lo permite
# (modo desarrollador), si no hardlink. Un hardlink se rompe cuando git o herdr
# reescriben el archivo: por eso -Check.
param([switch]$Check)

$repo  = Split-Path -Parent $PSScriptRoot
$herdr = Join-Path $env:USERPROFILE ".config\herdr-app"
$yazi  = Join-Path $env:APPDATA "yazi\config"
$micro = Join-Path $env:USERPROFILE ".config\micro"

$dirs = @(
  @("mods\rather-bar",    "$herdr\mods\rather-bar"),
  @("mods\rather-pane",   "$herdr\mods\rather-pane"),
  @("mods\rather-side",   "$herdr\mods\rather-side"),
  @("mods\rather-status", "$herdr\mods\rather-status"),
  @("rather.yazi",      "$yazi\flavors\rather.yazi"),
  @("rather-git.yazi",  "$yazi\plugins\rather-git.yazi"),
  @("micro",            "$micro\colorschemes")
)
$files = @(
  @("themes\rather.json",  "$herdr\themes\rather.json"),
  @("layouts\rather.json", "$herdr\layouts\rather.json")
)

function Test-Same($a, $b) {
  # Mismo archivo en disco (enlace) o, si no, mismo contenido.
  $ia = (Get-Item $a); $ib = (Get-Item $b)
  if ($ib.LinkType -eq "SymbolicLink") { return ((Resolve-Path $ib.Target).Path -eq (Resolve-Path $a).Path) }
  $sa = (fsutil file queryFileID $a) -replace '.*: ', ''; $sb = (fsutil file queryFileID $b) -replace '.*: ', ''
  return ($sa -eq $sb)
}

$ok = $true; $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backups = Join-Path $env:USERPROFILE ".config\rather-theme-backups\$stamp"
function Save-Old($path) {
  # Fuera de la config: en mods/ herdr cargaría la copia como otro mod.
  New-Item -ItemType Directory -Force $backups | Out-Null
  Move-Item $path (Join-Path $backups ((Split-Path $path -Leaf) + "." + (Split-Path (Split-Path $path) -Leaf)))
}
foreach ($d in $dirs) {
  $src = Join-Path $repo $d[0]; $dst = $d[1]
  $item = Get-Item $dst -ErrorAction SilentlyContinue
  $linked = $item -and $item.LinkType -eq "Junction" -and ((Resolve-Path $item.Target -ErrorAction SilentlyContinue).Path -eq (Resolve-Path $src).Path)
  if ($linked) { "ok        $dst"; continue }
  if ($Check) { "SUELTO    $dst"; $ok = $false; continue }
  if ($item) { if ($item.LinkType) { $item.Delete() } else { Save-Old $dst } }
  New-Item -ItemType Directory -Force (Split-Path $dst) | Out-Null
  New-Item -ItemType Junction -Path $dst -Target $src | Out-Null
  "enlazado  $dst"
}
foreach ($f in $files) {
  $src = Join-Path $repo $f[0]; $dst = $f[1]
  if ((Test-Path $dst) -and (Test-Same $src $dst)) { "ok        $dst"; continue }
  if ($Check) {
    $same = (Test-Path $dst) -and ((Get-FileHash $src).Hash -eq (Get-FileHash $dst).Hash)
    if ($same) { "COPIA     $dst (mismo contenido, sin enlace)" } else { "DISTINTO  $dst (compara con el repo antes de volver a enlazar)" }
    $ok = $false; continue
  }
  if (Test-Path $dst) {
    if ((Get-FileHash $src).Hash -ne (Get-FileHash $dst).Hash) { "DISTINTO  ${dst}: no lo toco, compara con el repo"; $ok = $false; continue }
    Save-Old $dst
  }
  try { New-Item -ItemType SymbolicLink -Path $dst -Target $src -ErrorAction Stop | Out-Null; "symlink   $dst" }
  catch { New-Item -ItemType HardLink -Path $dst -Target $src | Out-Null; "hardlink  $dst" }
}
if (-not $ok) { exit 1 }
