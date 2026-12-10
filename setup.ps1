# E20E-Hub self-host setup for Windows (PowerShell 5.1+).
# E20E-Hub setup wizard for Windows: asks a few questions, writes the settings file and starts the site.
#
#   .\setup.ps1          Docker Compose (.env)
#   .\setup.ps1 -Helm    Helm values (ea-hub-values.yaml)
#   .\setup.ps1 -Address hub.example.com
#                        change only the site address of an existing installation
#                        (no questions; HTTPS for a domain), then restart
#
# If Windows blocks the script:  powershell -ExecutionPolicy Bypass -File .\setup.ps1
param([switch]$Helm, [string]$Address = '')
$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}

function Say([string]$t) { Write-Host "  $t" }
function Title([string]$t) { Write-Host ""; Write-Host $t -ForegroundColor Cyan }
function Warn([string]$t) { Write-Host "! $t" -ForegroundColor Yellow }
function Fail([string]$t) { Write-Host "x $t" -ForegroundColor Red; exit 1 }
# Windows PowerShell 5.1 turns what a program writes to stderr, once redirected, into errors that
# 'Stop' makes fatal (docker image inspect of an image not here yet, docker info while Docker
# starts): such calls run through Native, which only lets the exit code speak.
function Native([scriptblock]$b) { $ErrorActionPreference = 'Continue'; & $b }

function New-Secret([int]$bytes = 32) {
  $b = New-Object byte[] $bytes
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  return (($b | ForEach-Object { $_.ToString('x2') }) -join '')
}

# Existing answers become defaults; existing secrets are kept (the database uses them).
$old = @{}
if (Test-Path .env) {
  foreach ($line in Get-Content .env -Encoding UTF8) {
    if ($line -match '^([A-Z_][A-Z0-9_]*)=(.*)$') {
      $v = $Matches[2].Trim()
      if ($v.Length -ge 2 -and (($v[0] -eq "'" -and $v[-1] -eq "'") -or ($v[0] -eq '"' -and $v[-1] -eq '"'))) { $v = $v.Substring(1, $v.Length - 2) }
      $old[$Matches[1]] = $v
    }
  }
}
function Old([string]$k, [string]$d = '') { if ($old.ContainsKey($k) -and $old[$k]) { return $old[$k] } else { return $d } }

$script:NonInteractive = $false
function Ask([string]$q, [string]$def = '') {
  if ($script:NonInteractive) { return $def }
  while ($true) {
    $p = if ($def) { "  $q [$def]" } else { "  $q" }
    $a = Read-Host $p
    if (-not $a) { $a = $def }
    if ($a -notmatch "'") { return $a }
    Warn "Please avoid the ' character."
  }
}
function Ask-Secret([string]$q) {
  if ($script:NonInteractive) { return '' }
  while ($true) {
    $s = Read-Host "  $q" -AsSecureString
    $a = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
    if ($a -notmatch "'") { return $a }
    Warn "Please avoid the ' character."
  }
}
function Yes([string]$q, [bool]$def = $true) {
  if ($script:NonInteractive) { return $def }
  $hint = if ($def) { 'Y/n' } else { 'y/N' }
  $a = Read-Host "  $q [$hint]"
  if (-not $a) { return $def }
  return ($a -match '^[Yy]')
}
function Q([string]$v) { return "'" + $v + "'" }

Write-Host ""
Write-Host "E20E-Hub setup" -ForegroundColor Green
Say "Press Enter to accept the value in [brackets]."

if (-not $Helm) {
  if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Warn "Docker is not installed. Install Docker Desktop first: https://docs.docker.com/desktop/setup/install/windows-install/"
    exit 1
  }
  Native { docker compose version *> $null }
  if ($LASTEXITCODE -ne 0) { Warn "Docker Compose v2 is required: update Docker Desktop."; exit 1 }
}

# deploy/install.ps1: no questions (EA_HUB_YES=1) and the address it was given (EA_HUB_ADDRESS).
$newAddress = "$env:EA_HUB_ADDRESS" -replace '^https?://', '' -replace '/.*$', ''
if ($env:EA_HUB_YES -eq '1') { $script:NonInteractive = $true }
if ($Address) {
  # Change the address only: every other answer is kept from .env, nothing is asked.
  $Address = $Address -replace '^https?://', '' -replace '/.*$', ''
  if ($Address -notmatch '^[A-Za-z0-9.:-]+$') { Fail "not a domain or IP: $Address" }
  if (-not (Old 'APP_ENCRYPTION_KEY')) { Fail "no installation here yet: run .\setup.ps1 first" }
  $script:NonInteractive = $true
}

# ---------- 1. address ----------
Title "1) Site address"
Say "Type a domain name (like hub.example.com) or an IP address, or leave it empty to try E20E-Hub on this computer."
Say "Domain (hub.example.com), an IP address, or empty to try it on this computer."
$defHost = (Old 'APP_URL' 'http://localhost') -replace '^https?://', '' -replace ':\d+$', ''
if ($defHost -eq 'localhost') { $defHost = '' }
if ($Address) { $defHost = ($Address -replace ':\d+$', '') }
elseif ($newAddress) { $defHost = ($newAddress -replace ':\d+$', '') }
$hostName = (Ask "Address" $defHost) -replace '^https?://', '' -replace '/.*$', ''
$httpPort = Old 'HTTP_PORT' '80'
$httpsPort = Old 'HTTPS_PORT' '443'
$port = if ($httpsPort -ne '443') { ":$httpsPort" } else { '' }
$siteAddress = ':80'  # older Caddyfiles only; Caddy now serves the address the app approves
$tlsIssuer = Old 'TLS_ISSUER' 'acme'
if (-not $hostName -or $hostName -eq 'localhost') {
  # A trial on this computer only: no certificate authority can reach it.
  $hostName = 'localhost'
  $appUrl = "http://localhost" + $(if ($httpPort -ne '80') { ":$httpPort" } else { '' })
} elseif ($hostName -match '^\d+\.\d+\.\d+\.\d+$') {
  # An IP: HTTPS right away on its temporary name (sslip.io points it back to this IP).
  $appUrl = "https://$($hostName -replace '\.', '-').sslip.io$port"
  if ($hostName -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)') {
    $tlsIssuer = 'internal'
    Say "Private network: Caddy's own certificate (browsers warn until its root is installed)."
  } else {
    Say "A temporary HTTPS address until you set your domain in the admin panel (Settings → Application health)."
  }
} else {
  $appUrl = "https://$hostName$port"
  Say "The domain must point to this server, and ports 80 and 443 must be open."
}
Say "→ $appUrl"

# ---------- the admin account ----------
# Not asked: the first admin is created in the browser at <site>/setup with the one-time setup
# code shown at the end. An installation that already has ADMIN_EMAIL / ADMIN_PASSWORD in .env
# keeps them (they create the admin during the deployment, for automated installs).
$adminEmail = Old 'ADMIN_EMAIL'
$adminPassword = Old 'ADMIN_PASSWORD'

# Contact-form messages go to the admin e-mail (the one chosen at /setup when empty here); a new
# site starts with the E20E design and content. CONTACT_EMAIL, SEED_CONTENT=false in .env.
$contactEmail = Old 'CONTACT_EMAIL' $adminEmail
$seedContent = Old 'SEED_CONTENT' 'true'

# ---------- 3. database ----------
Title "2) Database"
$pgPassword = Old 'POSTGRES_PASSWORD'
if ($pgPassword) {
  Say "Keeping the existing PostgreSQL password."
} else {
  $pgPassword = Ask-Secret "PostgreSQL password (Enter = generate one, recommended)"
  if (-not $pgPassword) { $pgPassword = New-Secret 24 }
}
$appDbPassword = Old 'APP_DB_PASSWORD' (New-Secret 24)
$encKey = Old 'APP_ENCRYPTION_KEY' (New-Secret 32)
$cronSecret = Old 'CRON_SECRET' (New-Secret 32)

# E-mail (SMTP) and optional keys (OpenAI, Turnstile) are not asked: the site runs without them,
# and what .env already has is kept.
$smtpHost = Old 'SMTP_HOST'; $smtpPort = Old 'SMTP_PORT' '587'; $smtpUser = Old 'SMTP_USER'
$smtpPassword = Old 'SMTP_PASSWORD'; $smtpFrom = Old 'SMTP_FROM'; $smtpSecure = Old 'SMTP_SECURE'
$openai = Old 'OPENAI_API_KEY'; $tsSite = Old 'TURNSTILE_SITE_KEY'; $tsSecret = Old 'TURNSTILE_SECRET_KEY'

$utf8 = New-Object System.Text.UTF8Encoding $false

if ($Helm) {
  $tls = if ($appUrl.StartsWith('https://')) { 'true' } else { 'false' }
  $secure = if ($smtpSecure -eq 'true') { 'true' } else { 'false' }
  $yaml = @"
# Generated by setup.ps1 — contains secrets, keep it private.
# helm upgrade --install ea-hub ./deploy/helm/ea-hub -n ea-hub --create-namespace -f ea-hub-values.yaml
appUrl: $(Q $appUrl)
ingress:
  enabled: true
  host: $(Q $hostName)
  tls: $tls
admin:
  email: $(Q $adminEmail)
  password: $(Q $adminPassword)
secrets:
  postgresPassword: $(Q $pgPassword)
  appDbPassword: $(Q $appDbPassword)
  appEncryptionKey: $(Q $encKey)
  cronSecret: $(Q $cronSecret)
smtp:
  host: $(Q $smtpHost)
  port: $smtpPort
  secure: $secure
  user: $(Q $smtpUser)
  password: $(Q $smtpPassword)
  from: $(Q $smtpFrom)
features:
  openaiApiKey: $(Q $openai)
  turnstileSiteKey: $(Q $tsSite)
  turnstileSecretKey: $(Q $tsSecret)
"@
  [IO.File]::WriteAllText((Join-Path $PSScriptRoot 'ea-hub-values.yaml'), $yaml, $utf8)
  Write-Host "✓ wrote ea-hub-values.yaml" -ForegroundColor Green
  Say "helm upgrade --install ea-hub ./deploy/helm/ea-hub -n ea-hub --create-namespace -f ea-hub-values.yaml"
  exit 0
}

$reset = if ((Old 'ADMIN_PASSWORD') -and (Old 'ADMIN_PASSWORD') -ne $adminPassword) { 'true' } else { 'false' }
# The app image matches the files of this folder: at a release tag, or in an offline bundle
# (.env.example names its version), that version; otherwise :latest. Images of this project
# with another version are moved to it; any other image (your own registry) is kept.
$imageRepo = 'ghcr.io/e20e-tools/ea-hub-selfhost'
$pin = ''
try { $t = (& git describe --tags --exact-match 2>$null); if ($t -match '^v(\d+\.\d+\.\d+)$') { $pin = $Matches[1] } } catch {}
if (-not $pin -and (Test-Path (Join-Path $PSScriptRoot '.env.example'))) {
  $m = Select-String -Path (Join-Path $PSScriptRoot '.env.example') -Pattern '^EA_HUB_IMAGE=ghcr\.io/e20e-tools/ea-hub-selfhost:(\d[\d.]*)$' | Select-Object -First 1
  if ($m) { $pin = $m.Matches[0].Groups[1].Value }
}
$image = Old 'EA_HUB_IMAGE' ''
if (-not $image -or $image -match '^ghcr\.io/e20e-tools/ea-hub-selfhost:(latest|\d[\d.]*)$') {
  $image = if ($pin) { "${imageRepo}:$pin" } else { "${imageRepo}:latest" }
}
$envText = @"
# Generated by setup.ps1 on $((Get-Date).ToUniversalTime().ToString('yyyy-MM-dd')). Contains secrets — never share or commit it.
# Generated by setup.ps1. Contains secrets: do not share it or commit it.
APP_URL=$(Q $appUrl)
SITE_ADDRESS=$(Q $siteAddress)
HTTP_PORT=$httpPort
HTTPS_PORT=$httpsPort

ADMIN_EMAIL=$(Q $adminEmail)
ADMIN_PASSWORD=$(Q $adminPassword)
ADMIN_RESET_PASSWORD=$reset

# Built-in design and content, loaded on the first setup of a new database only.
CONTACT_EMAIL=$(Q $contactEmail)
SEED_CONTENT=$seedContent

POSTGRES_PASSWORD=$(Q $pgPassword)
APP_DB_PASSWORD=$(Q $appDbPassword)
APP_ENCRYPTION_KEY=$(Q $encKey)
CRON_SECRET=$(Q $cronSecret)

SMTP_HOST=$(Q $smtpHost)
SMTP_PORT=$smtpPort
SMTP_SECURE=$(Q $smtpSecure)
SMTP_USER=$(Q $smtpUser)
SMTP_PASSWORD=$(Q $smtpPassword)
SMTP_FROM=$(Q $smtpFrom)
RESEND_API_KEY=$(Q (Old 'RESEND_API_KEY'))

OPENAI_API_KEY=$(Q $openai)
GROQ_API_KEY=$(Q (Old 'GROQ_API_KEY'))
TURNSTILE_SITE_KEY=$(Q $tsSite)
TURNSTILE_SECRET_KEY=$(Q $tsSecret)

EA_HUB_IMAGE=$(Q $image)
WITH_LOCAL_MODEL=$(Old 'WITH_LOCAL_MODEL' '1')
BACKUP_KEEP_DAYS=$(Old 'BACKUP_KEEP_DAYS' '14')
BACKUP_HOUR_UTC=$(Old 'BACKUP_HOUR_UTC' '1')
ALERTS=$(Old 'ALERTS')
UPDATE_CHECK=$(Old 'UPDATE_CHECK')
BACKUP_VERIFY_DAY=$(Old 'BACKUP_VERIFY_DAY')
TLS_ISSUER=$(Q $tlsIssuer)
"@
[IO.File]::WriteAllText((Join-Path $PSScriptRoot '.env'), $envText, $utf8)
Write-Host "✓ wrote .env" -ForegroundColor Green

if ($env:SETUP_NO_START -ne '1') { # starts right away (SETUP_NO_START=1 only writes .env)
  Say "Getting the images (the first time takes a few minutes)…"
  Native { docker image inspect $image *> $null }
  $haveLocal = ($LASTEXITCODE -eq 0)
  # A registry or a home connection can drop a download now and then: try a few times before
  # building from source (an offline install with the image already loaded tries once).
  $tries = $(if ($haveLocal) { 1 } else { 4 })
  for ($try = 1; $try -le $tries; $try++) {
    docker pull $image
    if ($LASTEXITCODE -eq 0) { break }
    if ($try -lt $tries) { Say "The download failed; trying again in $($try * 10) s ($try/$tries)…"; Start-Sleep -Seconds ($try * 10) }
  }
  if ($LASTEXITCODE -ne 0 -and $haveLocal) {
    Say "Using the local image (offline install)."
  } elseif ($LASTEXITCODE -ne 0) {
    Say "The app image cannot be downloaded: building it locally…"
    docker compose build
    if ($LASTEXITCODE -ne 0) { Warn "The build failed."; exit 1 }
  }
  # The other images (database, web server…): only those not here yet, with the same retries.
  for ($try = 1; $try -le 4; $try++) {
    docker compose pull -q --policy missing
    if ($LASTEXITCODE -eq 0) { break }
    if ($try -lt 4) { Say "The download failed; trying again in $($try * 10) s ($try/4)…"; Start-Sleep -Seconds ($try * 10) }
  }
  docker compose up -d
  if ($LASTEXITCODE -ne 0) { Warn "Could not start. See: docker compose logs"; exit 1 }
  Say "Waiting for the site…"
  for ($i = 0; $i -lt 90; $i++) {
    $h = Native { docker compose ps app --format '{{.Health}}' 2>$null }
    if ($h -match 'healthy') { break }
    Start-Sleep -Seconds 4
  }
  Write-Host ""
  Write-Host "✓ E20E-Hub is running: $appUrl" -ForegroundColor Green
  $db = Old 'POSTGRES_DB' 'eahub'
  $hasAdmin = (Native { docker compose exec -T db psql -U postgres -d $db -tAc "select exists (select 1 from public.user_roles where role = 'admin')" 2>$null } | Out-String).Trim()
  if ($adminEmail -or $hasAdmin -eq 't') {
    Say "Admin panel: $appUrl/admin$(if ($adminEmail) { "  ($adminEmail)" })"
  } else {
    $code = (Native { docker compose exec -T app node selfhost/scripts/setup-code.mjs 2>$null } | Out-String).Trim()
    if (-not $code) { $code = 'docker compose exec app node selfhost/scripts/setup-code.mjs' }
    Write-Host ""
    Write-Host "Create the admin account: open $appUrl/setup" -ForegroundColor Green
    Say "Setup code: $code"
    Say "(it works once, until the admin account exists)"
  }
  Say "Logs: docker compose logs -f app"
} else {
  Say "To start it later:  docker compose up -d"
  if (-not $adminEmail) { Say "Then create the admin account at $appUrl/setup (setup code: docker compose exec app node selfhost/scripts/setup-code.mjs)" }
}
