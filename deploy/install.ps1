# E20E-Hub installer for Windows (Docker Desktop): checks and installs what is needed, asks only
# the site address, installs E20E-Hub, and on a later run finds the installation and updates it.
#
#   irm https://raw.githubusercontent.com/E20E-Tools/E20E-Hub/main/deploy/install.ps1 | iex
#
# With options (in PowerShell):
#   & ([scriptblock]::Create((irm https://raw.githubusercontent.com/E20E-Tools/E20E-Hub/main/deploy/install.ps1))) -Yes
#
#   -Dir D        the installation folder (default: $HOME\ea-hub)
#   -Address A    the site address (empty: this computer only, http://localhost)
#   -Version V    a release such as 1.6.5 (default: the newest)
#   -From F       install from a downloaded copy of this repository instead of downloading it
#   -Yes          no questions
#   -Check        show what would happen, change nothing
#   -Uninstall    remove E20E-Hub; its data stays, so installing again picks it up
#   -Purge        with -Uninstall: delete the data too (the backups are copied out first)
#
# The same answers as environment variables: EA_HUB_DIR, EA_HUB_ADDRESS, EA_HUB_VERSION,
# EA_HUB_FROM, EA_HUB_YES=1 (for irm | iex, which takes no options). EA_HUB_RELEASES: a mirror of
# the releases' files (laid out like https://github.com/E20E-Tools/E20E-Hub/releases/download).
param(
  [string]$Dir = $(if ($env:EA_HUB_DIR) { $env:EA_HUB_DIR } else { Join-Path $HOME 'ea-hub' }),
  [string]$Address = $env:EA_HUB_ADDRESS,
  [string]$Version = $env:EA_HUB_VERSION,
  [string]$From = $env:EA_HUB_FROM,
  [switch]$Yes = ($env:EA_HUB_YES -eq '1'),
  [switch]$Check,
  [switch]$Uninstall,
  [switch]$Purge
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue' # Invoke-WebRequest is much faster without the bar
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$Repo = 'E20E-Tools/E20E-Hub'

function Title([string]$t) { Write-Host ""; Write-Host "== $t" -ForegroundColor Cyan }
function Say([string]$t) { Write-Host "  $t" }
function Ok([string]$t) { Write-Host "  + $t" -ForegroundColor Green }
function Warn([string]$t) { Write-Host "  ! $t" -ForegroundColor Yellow }
function Fail([string]$t) { Write-Host ""; Write-Host "x $t" -ForegroundColor Red; exit 1 }
# Windows PowerShell 5.1 turns what a program writes to stderr, once redirected, into errors that
# 'Stop' makes fatal (docker image inspect of an image not here yet, docker info while Docker
# starts): such calls run through Native, which only lets the exit code speak.
function Native([scriptblock]$b) { $ErrorActionPreference = 'Continue'; & $b }
function Confirm([string]$q) {
  if ($Yes) { return $true }
  $a = Read-Host "  $q [Y/n]"
  return -not ($a -match '^[nN]')
}
function Run([scriptblock]$b, [string]$what) {
  if ($Check) { Say "would: $what" } else { & $b }
}
function Compose { docker compose @args; if ($LASTEXITCODE -ne 0) { Fail "docker compose $args failed" } }

if ($Purge -and -not $Uninstall) { Fail "-Purge goes with -Uninstall." }
Write-Host "E20E-Hub installer (Windows)" -ForegroundColor Green
if ($Check) { Say "Check mode: nothing will be changed." }

# ---------------------------------------------------------------- the release
if ($From) {
  $From = (Resolve-Path $From).Path
  if (-not (Test-Path (Join-Path $From 'deploy/helm/ea-hub/Chart.yaml'))) { Fail "-From $From is not a copy of E20E-Hub self-host." }
  $Version = ((Select-String -Path (Join-Path $From 'deploy/helm/ea-hub/Chart.yaml') -Pattern '^version:\s*(.+)$').Matches[0].Groups[1].Value).Trim()
  Say "E20E-Hub $Version from $From"
} else {
  if (-not $Version) {
    try { $Version = (Invoke-RestMethod "https://api.github.com/repos/$Repo/releases/latest" -TimeoutSec 20).tag_name }
    catch { Fail "Could not read the newest release from GitHub: give one with -Version 1.6.5." }
  }
  $Version = $Version -replace '^v', ''
  Say "E20E-Hub $Version"
}

# ---------------------------------------------------------------- 1. Docker Desktop
Title "1. Docker Desktop"
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  if ($Uninstall) { Fail "Docker is not installed: there is nothing to remove." }
  if ($Check) { Say "would install Docker Desktop (winget), then ask you to start it" }
  elseif ((Get-Command winget -ErrorAction SilentlyContinue) -and (Confirm "Docker Desktop is missing. Install it now (winget; Windows asks for administrator rights)?")) {
    winget install -e --id Docker.DockerDesktop --accept-package-agreements --accept-source-agreements
    Fail "Docker Desktop is installed. Start it (and sign out and in, or restart, if Windows asks), then run this installer again."
  } else {
    Fail "Install Docker Desktop first: https://docs.docker.com/desktop/setup/install/windows-install/ , then run this again."
  }
} else { Ok "docker found" }
if (-not $Check) {
  Native { docker info *> $null }
  if ($LASTEXITCODE -ne 0) {
    $exe = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
    if (Test-Path $exe) { Say "Starting Docker Desktop..."; Start-Process $exe }
    for ($i = 0; $i -lt 60; $i++) { Start-Sleep -Seconds 5; Native { docker info *> $null }; if ($LASTEXITCODE -eq 0) { break } }
    if ($LASTEXITCODE -ne 0) { Fail "Docker is not running: start Docker Desktop, then run this again." }
  }
  Ok "Docker is running"
  Native { docker compose version *> $null }
  if ($LASTEXITCODE -ne 0) { Fail "Docker Compose v2 is required: update Docker Desktop." }
}

$envFile = Join-Path $Dir '.env'
$installed = Test-Path $envFile

# ---------------------------------------------------------------- remove
if ($Uninstall) {
  if (-not $installed) { Fail "No E20E-Hub installation in $Dir (another folder: -Dir)." }
  Title "Remove E20E-Hub"
  $keep = "$Dir-backups-$(Get-Date -Format 'yyyyMMdd-HHmm')"
  if ($Purge) {
    Say "- the containers, and the data: database, uploaded files, the folder $Dir"
    Say "- a last backup is taken and every backup is copied to $keep first"
    if (-not $Check -and -not $Yes) {
      if ((Read-Host "  The data is deleted for good. Type delete to go on") -ne 'delete') { Fail "Stopped: nothing was removed." }
    }
  } else {
    Say "- the containers; kept: the data (Docker volumes) and $Dir with its backups"
    if (-not (Confirm "Remove it?")) { Fail "Stopped: nothing was removed." }
  }
  Push-Location $Dir
  try {
    if ($Purge) {
      Run { Native { docker compose exec -T backup sh /backup/backup.sh now }; if ($LASTEXITCODE -ne 0) { Warn "No last backup (the backup service is not running): the existing ones are kept." } } 'a last backup'
      Run { Copy-Item -Recurse (Join-Path $Dir 'backups') $keep } "copy the backups to $keep"
      Run { Compose down -v --remove-orphans } 'docker compose down -v'
    } else {
      Run { Compose down --remove-orphans } 'docker compose down'
    }
  } finally { Pop-Location }
  if ($Purge) {
    Run { Remove-Item -Recurse -Force $Dir } "delete $Dir"
    if (-not $Check) { Ok "E20E-Hub and its data are removed. The backups are in $keep." }
  } elseif (-not $Check) { Ok "E20E-Hub is removed; its data stays (run this again to install it with the same data)." }
  exit 0
}

# ---------------------------------------------------------------- the files of the release
function Get-Release([string]$into) {
  if ($From) { Copy-Item -Recurse -Force (Join-Path $From '*') $into }
  else {
    $zip = Join-Path ([IO.Path]::GetTempPath()) "ea-hub-$Version.zip"
    $tmp = Join-Path ([IO.Path]::GetTempPath()) "ea-hub-$Version"
    # Since 1.6.18 every release has ea-hub-selfhost-<version>.zip and its SHA-256: the download
    # is checked against it. A mirror (EA_HUB_RELEASES, laid out like GitHub's) is always checked.
    $base = $(if ($env:EA_HUB_RELEASES) { $env:EA_HUB_RELEASES.TrimEnd('/') } else { "https://github.com/$Repo/releases/download" })
    $checked = [bool]$env:EA_HUB_RELEASES
    if (-not $checked) { try { $checked = [version]$Version -ge [version]'1.6.18' } catch { $checked = $true } }
    if ($checked) {
      $asset = "$base/v$Version/ea-hub-selfhost-$Version.zip"
      Invoke-WebRequest $asset -OutFile $zip -UseBasicParsing
      $sum = (Invoke-WebRequest "$asset.sha256" -UseBasicParsing).Content
      if ($sum -is [byte[]]) { $sum = [Text.Encoding]::ASCII.GetString($sum) } # served as a binary file
      $want = ("$sum".Trim() -split '\s+')[0]
      $got = (Get-FileHash $zip -Algorithm SHA256).Hash
      if (-not $want -or $got -ne $want.Trim().ToUpperInvariant()) {
        Remove-Item -Force $zip
        Fail "The download of E20E-Hub $Version does not match its checksum: nothing was changed."
      }
    } else {
      Warn "E20E-Hub $Version is older than 1.6.18: its files come without a checksum (GitHub's source archive)."
      Invoke-WebRequest "https://github.com/$Repo/archive/refs/tags/v$Version.zip" -OutFile $zip -UseBasicParsing
    }
    if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
    Expand-Archive $zip -DestinationPath $tmp
    # The archive holds one folder (ea-hub-selfhost-<version>): its content is the release.
    $root = Get-ChildItem $tmp -Directory | Select-Object -First 1
    Copy-Item -Recurse -Force (Join-Path $root.FullName '*') $into
    Remove-Item -Recurse -Force $tmp, $zip
  }
  # No git history here: name the release's image in .env.example, as the offline bundle does,
  # so setup.ps1 pins it (and the next run can tell which version is installed).
  $ex = Join-Path $into '.env.example'
  if (Test-Path $ex) {
    (Get-Content $ex) -replace '^EA_HUB_IMAGE=ghcr\.io/e20e-tools/ea-hub-selfhost:latest$', "EA_HUB_IMAGE=ghcr.io/e20e-tools/ea-hub-selfhost:$Version" |
      Set-Content -Path $ex -Encoding UTF8
  }
}
function Start-Setup {
  # The wizard reads these: no questions with -Yes, and the address given here.
  $env:EA_HUB_YES = $(if ($Yes) { '1' } else { '0' })
  $env:EA_HUB_ADDRESS = $Address
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Dir 'setup.ps1')
  if ($LASTEXITCODE -ne 0) { Fail "The setup did not finish (see above)." }
}

# ---------------------------------------------------------------- update
if ($installed) {
  $current = ''
  $line = Select-String -Path $envFile -Pattern "^EA_HUB_IMAGE='?ghcr\.io/e20e-tools/ea-hub-selfhost:([0-9.]+)'?$" | Select-Object -First 1
  if ($line) { $current = $line.Matches[0].Groups[1].Value }
  Title "2. E20E-Hub is installed in ${Dir}: updating it"
  if ($current -eq $Version) {
    # Same release: bring the running installation in line with it, and change only what differs.
    #  - a newer image under the same tag (a security rebuild, postgres:16-alpine...) is downloaded;
    #  - docker compose recreates only the containers whose image or settings (.env) changed;
    #  - containers that were stopped or removed (Docker Desktop, -Uninstall keeps .env and the
    #    data) are started again with their data.
    if ($Check) { Say "would: download newer images of $Version if there are any, then start or recreate only the containers whose image or settings changed"; exit 0 }
    Say "E20E-Hub $Version is installed: looking for newer images and changed settings"
    $state = { # service -> "id state" of every container of this installation
      $m = @{}
      Native { docker compose ps -a --format '{{.Service}} {{.ID}} {{.State}}' 2>$null } | ForEach-Object {
        $p = "$_".Trim() -split '\s+'
        if ($p.Count -ge 3) { $m[$p[0]] = "$($p[1]) $($p[2])" }
      }
      $m
    }
    $changes = @()
    Push-Location $Dir
    try {
      $before = & $state
      # A dropped download is tried again; offline (no registry), the images here are used.
      $pulled = $false
      for ($try = 1; $try -le 4; $try++) {
        docker compose pull -q
        if ($LASTEXITCODE -eq 0) { $pulled = $true; break }
        if ($try -lt 4) { Say "The download failed; trying again in $($try * 10) s ($try/4)..."; Start-Sleep -Seconds ($try * 10) }
      }
      if (-not $pulled) { Warn "Could not look for newer images (offline?): the images on this computer are used." }
      Compose up -d --remove-orphans
      $after = & $state
      foreach ($svc in ($after.Keys | Sort-Object)) {
        $id, $st = $after[$svc] -split ' '
        if ($st -ne 'running') { continue } # one-off steps (migrate, backup before migrate)
        if (-not $before.ContainsKey($svc)) { $changes += "$svc (started)" }
        elseif (($before[$svc] -split ' ')[0] -ne $id) { $changes += "$svc (updated)" }
        elseif (($before[$svc] -split ' ')[1] -ne 'running') { $changes += "$svc (started)" }
      }
    } finally { Pop-Location }
    $url = Select-String -Path $envFile -Pattern "^APP_URL='?([^']*)'?$" | Select-Object -First 1
    $at = $(if ($url) { ': ' + $url.Matches[0].Groups[1].Value } else { '' })
    if ($changes) { Ok "E20E-Hub $Version is running$at"; Say "changed: $($changes -join ', ')" }
    else { Ok "Already on ${Version} and nothing new: no container changed$at" }
    exit 0
  }
  Say "Installed: $(if ($current) { $current } else { 'unknown' }), new: $Version (your settings are kept; a backup is taken first)"
  if (-not (Confirm "Update to ${Version}?")) { Fail "Stopped." }
  if ($Check) { Say "would: take a backup, put the $Version files in $Dir (keeping .env and backups), start it"; exit 0 }
  Push-Location $Dir
  try {
    Native { docker compose exec -T backup sh /backup/backup.sh now }
    if ($LASTEXITCODE -ne 0) { if (-not (Confirm "No backup could be taken (is E20E-Hub stopped? its data stays in the Docker volumes). Update anyway?")) { Fail "Stopped." } }
  } finally { Pop-Location }
  # The new files over the old ones; .env (the secrets) and backups\ stay as they are.
  Get-Release $Dir
  Start-Setup
  Ok "E20E-Hub $Version is running."
  exit 0
}

# ---------------------------------------------------------------- new installation
Title "2. New installation in $Dir"
if ((Test-Path $Dir) -and (Get-ChildItem $Dir -Force | Select-Object -First 1)) { Fail "$Dir exists and is not empty: choose another folder with -Dir." }
if (-not $Address -and -not $Yes) {
  Say "The site's address: a domain name pointing to this computer, or empty to use it on this computer only."
  $Address = Read-Host "  Address []"
}
if ($Check) { Say "would: download E20E-Hub $Version to $Dir, run its setup and start it"; exit 0 }
New-Item -ItemType Directory -Force $Dir | Out-Null
Say "Downloading E20E-Hub $Version to $Dir"
Get-Release $Dir
Start-Setup
Say "Run this installer again later to update E20E-Hub."
