# Keycloak 24 sans Docker, port 8180, realm saferoute importe (users : user1/user1 USER, admin1/admin1 ADMIN)
# --db=dev-mem : base Keycloak en memoire (plus de fichier H2 verrouille) ; le realm est reimporte a chaque demarrage
$ProgressPreference = 'SilentlyContinue'
$kc = Join-Path $env:USERPROFILE 'keycloak-24.0.5'
if (-not (Test-Path $kc)) {
    Write-Host "Telechargement de Keycloak 24.0.5 (environ 150 Mo)..."
    Invoke-WebRequest https://github.com/keycloak/keycloak/releases/download/24.0.5/keycloak-24.0.5.zip -OutFile "$env:TEMP\kc.zip"
    Expand-Archive "$env:TEMP\kc.zip" $env:USERPROFILE -Force
}
New-Item -ItemType Directory -Force (Join-Path $kc 'data\import') | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'saferoute-realm.json') (Join-Path $kc 'data\import\') -Force
$env:KEYCLOAK_ADMIN = 'admin'; $env:KEYCLOAK_ADMIN_PASSWORD = 'admin'
& (Join-Path $kc 'bin\kc.bat') start-dev --db=dev-mem --http-port 8180 --import-realm
