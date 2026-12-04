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
  '*backup.sh now*' { New-Item -ItemType Directory -Force (Join-Path (Get-Location) 'backups/2026-01-01_0100') | Out-Null; exit 0 }
}
exit 0
'@ | Set-Content -Path (Join-Path $bin 'stand-in.ps1') -Encoding UTF8
'@powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stand-in.ps1" %*' | Set-Content -Path (Join-Path $bin 'docker.cmd') -Encoding ASCII
$env:PATH = "$bin;$env:PATH"

function Run-Installer([string[]]$more) {
  $out = & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'deploy/install.ps1') -Dir $dir -From $root -Yes @more 2>&1 | Out-String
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

Write-Host "== -Uninstall keeps the data"
Clear-Content $log
$out = Run-Installer @('-Uninstall')
Must ((Get-Content $log -Raw) -match 'docker compose down --remove-orphans') 'compose down'
Must (-not ((Get-Content $log -Raw) -match 'down -v')) 'no volumes deleted'
Must (Test-Path (Join-Path $dir '.env')) '.env kept'
Must ((Select-String -Path (Join-Path $dir '.env') -Pattern '^APP_ENCRYPTION_KEY=').Line -eq $key) 'the key kept'

Write-Host "== -Uninstall -Purge deletes it, the backups copied out"
Clear-Content $log
$out = Run-Installer @('-Uninstall', '-Purge')
Must ((Get-Content $log -Raw) -match 'docker compose down -v --remove-orphans') 'compose down -v'
Must (-not (Test-Path $dir)) 'the folder deleted'
Must ([bool](Get-ChildItem "$dir-backups-*" -Directory -ErrorAction SilentlyContinue)) 'the backups copied out'

Remove-Item -Recurse -Force $t -ErrorAction SilentlyContinue # the backups copy is inside it
Write-Host "All Windows installer checks passed."
