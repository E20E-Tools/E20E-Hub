# deploy/install.ps1 against a stand-in docker that records its calls: install, the second run
# (already on this version), remove with the data kept, and remove with the data (-Purge).
#   powershell -ExecutionPolicy Bypass -File selfhost/ci/test-installer-windows.ps1
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$t = Join-Path ([IO.Path]::GetTempPath()) "ea-hub-wintest-$PID"
$bin = Join-Path $t 'bin'
$dir = Join-Path $t 'ea-hub'
New-Item -ItemType Directory -Force $bin | Out-Null
$log = Join-Path $t 'calls.log'
$env:CALLS = $log

# The stand-in: answers what install.ps1 and setup.ps1 ask docker. A real program (docker.cmd),
# as docker.exe is: Windows PowerShell 5.1 treats a program's stderr apart from a script's.
@'
$a = $args -join ' '
Add-Content -Path $env:CALLS -Value "docker $a"
switch -Wildcard ($a) {
  'image inspect*' { [Console]::Error.WriteLine('Error response from daemon: No such image'); exit 1 }
  'compose ps app*' { 'healthy'; exit 0 }
  '*psql*' { 'f'; exit 0 }
  '*setup-code.mjs*' { 'ABCD-EFGH-JKLM-NPQR'; exit 0 }
  '*backup.sh now*' { if ($env:BACKUP_FAILS) { [Console]::Error.WriteLine('service "backup" is not running'); exit 1 }; New-Item -ItemType Directory -Force (Join-Path (Get-Location) 'backups/2026-01-01_0100') | Out-Null; exit 0 }
}
exit 0
'@ | Set-Content -Path (Join-Path $bin 'stand-in.ps1') -Encoding UTF8
'@powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stand-in.ps1" %*' | Set-Content -Path (Join-Path $bin 'docker.cmd') -Encoding ASCII
$env:PATH = "$bin;$env:PATH"

function Run-Installer([string[]]$more) {
  # Its stderr (docker's, passed on) is part of the output, not an error here: the exit code decides.
  $ErrorActionPreference = 'Continue'
  $out =& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'deploy/install.ps1') -Dir $dir -From $root -Yes @more 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) { Write-Host $out; throw "install.ps1 $more failed" }
  return $out
}
function Must([bool]$c, [string]$what) { if (-not $c) { Write-Host (Get-Content $log -Raw); throw "FAIL: $what" } }
$version = ((Select-String -Path (Join-Path $root 'deploy/helm/ea-hub/Chart.yaml') -Pattern '^version:\s*(.+)$').Matches[0].Groups[1].Value).Trim()

Write-Host "== install"
$out = Run-Installer @()
Must ($out -match 'Create the admin account: open http://localhost/setup') 'the setup link'
Must ($out -match 'ABCD-EFGH-JKLM-NPQR') 'the setup code'
Must ((Get-Content (Join-Path $dir '.env') -Raw) -match "EA_HUB_IMAGE='ghcr.io/e20e-tools/ea-hub-selfhost:$version'") 'the image pinned to the release'
Must ((Get-Content $log -Raw) -match 'docker compose up -d') 'compose up'
$key = (Select-String -Path (Join-Path $dir '.env') -Pattern '^APP_ENCRYPTION_KEY=').Line

Write-Host "== again: already on this version"
$out = Run-Installer @()
Must ($out -match "Already on ${version}") 'the second run finds the installation'

# An update from an older release: the path a real update takes (backup, the new files, setup.ps1
# again with images not pulled yet), which a run on the same version never reaches.
function Set-Installed([string]$v) {
  $f = Join-Path $dir '.env'
  (Get-Content $f) -replace "^EA_HUB_IMAGE=.*$", "EA_HUB_IMAGE='ghcr.io/e20e-tools/ea-hub-selfhost:$v'" | Set-Content $f
}
Write-Host "== update from an older release"
Set-Installed '1.0.0'
Clear-Content $log
$out = Run-Installer @()
Must ($out -match "Installed: 1\.0\.0, new: ${version}") 'the older release found'
Must ($out -match "E20E-Hub ${version} is running\.") 'the update finished'
Must ((Get-Content $log -Raw) -match 'backup\.sh now') 'a backup before the update'
Must ((Get-Content $log -Raw) -match 'image inspect') 'setup.ps1 ran again'
Must ((Get-Content (Join-Path $dir '.env') -Raw) -match "EA_HUB_IMAGE='ghcr.io/e20e-tools/ea-hub-selfhost:$version'") 'the new release pinned'
Must ((Select-String -Path (Join-Path $dir '.env') -Pattern '^APP_ENCRYPTION_KEY=').Line -eq $key) 'the key kept through the update'

Write-Host "== update with E20E-Hub stopped: no backup possible, the update still goes on"
Set-Installed '1.0.0'
$env:BACKUP_FAILS = '1'
try { $out = Run-Installer @() } finally { Remove-Item Env:BACKUP_FAILS }
Must ($out -match "E20E-Hub ${version} is running\.") 'the update finished without a backup'
Must ((Select-String -Path (Join-Path $dir '.env') -Pattern '^APP_ENCRYPTION_KEY=').Line -eq $key) 'the key kept'

Write-Host "== -Uninstall keeps the data"
Clear-Content $log
$out = Run-Installer @('-Uninstall')
Must ((Get-Content $log -Raw) -match 'docker compose down --remove-orphans') 'compose down'
Must (-not ((Get-Content $log -Raw) -match 'down -v')) 'no volumes deleted'
Must (Test-Path (Join-Path $dir '.env')) '.env kept'
Must ((Select-String -Path (Join-Path $dir '.env') -Pattern '^APP_ENCRYPTION_KEY=').Line -eq $key) 'the key kept'

Write-Host "== -Uninstall -Purge deletes it, the backups copied out (E20E-Hub stopped: no last backup)"
Clear-Content $log
$env:BACKUP_FAILS = '1'
try { $out = Run-Installer @('-Uninstall', '-Purge') } finally { Remove-Item Env:BACKUP_FAILS }
Must ($out -match 'No last backup') 'the missing last backup said'
Must ((Get-Content $log -Raw) -match 'docker compose down -v --remove-orphans') 'compose down -v'
Must (-not (Test-Path $dir)) 'the folder deleted'
Must ([bool](Get-ChildItem "$dir-backups-*" -Directory -ErrorAction SilentlyContinue)) 'the backups copied out'

Write-Host "== a downloaded release is checked against its SHA-256"
# A stand-in for the release's files (EA_HUB_RELEASES), built the way publish.yml builds them.
$srv = Join-Path $t 'releases'
New-Item -ItemType Directory -Force (Join-Path $srv "v$version") | Out-Null
$zipFile = Join-Path $srv "v$version/ea-hub-selfhost-$version.zip"
& git -C $root archive --format=zip --prefix="ea-hub-selfhost-$version/" -o $zipFile HEAD
if ($LASTEXITCODE -ne 0) { throw 'git archive failed' }
$web = Start-Process python -ArgumentList '-m', 'http.server', '8765', '--bind', '127.0.0.1', '--directory', $srv -PassThru -WindowStyle Hidden
try {
  Start-Sleep -Seconds 3
  $env:EA_HUB_RELEASES = 'http://127.0.0.1:8765'
  function Install-Downloaded {
    $ErrorActionPreference = 'Continue'
    $o =& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'deploy/install.ps1') -Dir $dir -Version $version -Yes 2>&1 | Out-String
    return @($LASTEXITCODE, $o)
  }
  ('0' * 64) + "  ea-hub-selfhost-$version.zip" | Set-Content -Path "$zipFile.sha256" -Encoding ASCII
  $code, $out = Install-Downloaded
  Must ($code -ne 0) 'a download with another checksum refused'
  Must ($out -match 'does not match its checksum') 'the refusal said'
  Must (-not (Test-Path (Join-Path $dir 'docker-compose.yml'))) 'nothing unpacked'
  (Get-FileHash $zipFile -Algorithm SHA256).Hash.ToLower() + "  ea-hub-selfhost-$version.zip" | Set-Content -Path "$zipFile.sha256" -Encoding ASCII
  $code, $out = Install-Downloaded
  if ($code -ne 0) { Write-Host $out }
  Must ($code -eq 0) 'the checked download installed'
  Must (Test-Path (Join-Path $dir 'docker-compose.yml')) 'the release unpacked'
  Must ((Get-Content (Join-Path $dir '.env') -Raw) -match "EA_HUB_IMAGE='ghcr.io/e20e-tools/ea-hub-selfhost:$version'") 'the image pinned to the release'
} finally {
  Remove-Item Env:EA_HUB_RELEASES -ErrorAction SilentlyContinue
  Stop-Process -Id $web.Id -Force -ErrorAction SilentlyContinue
}

Remove-Item -Recurse -Force $t -ErrorAction SilentlyContinue # the backups copy is inside it
Write-Host "All Windows installer checks passed."
