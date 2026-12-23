# Keycloak sans Docker, sur le port 8180, avec le realm saferoute.
# Le realm est importe au premier demarrage, puis conserve dans le dossier de Keycloak.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$version = '24.0.5'
$kc = Join-Path $env:USERPROFILE "keycloak-$version"

if (-not (Test-Path (Join-Path $kc 'bin\kc.bat'))) {
    Write-Host "Telechargement de Keycloak $version..."
    $zip = Join-Path $env:TEMP "keycloak-$version.zip"
    Invoke-WebRequest -UseBasicParsing "https://github.com/keycloak/keycloak/releases/download/$version/keycloak-$version.zip" -OutFile $zip
    Expand-Archive $zip $env:USERPROFILE -Force
    Remove-Item $zip
}

New-Item -ItemType Directory -Force (Join-Path $kc 'data\import') | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'saferoute-realm.json') (Join-Path $kc 'data\import') -Force

# Compte de la console d'administration, pour le developpement local uniquement
$env:KEYCLOAK_ADMIN = 'admin'
$env:KEYCLOAK_ADMIN_PASSWORD = 'admin'
& (Join-Path $kc 'bin\kc.bat') start-dev --http-port 8180 --import-realm
