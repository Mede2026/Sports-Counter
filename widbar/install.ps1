# Installe (ou met à jour) le widget Sports Counter pour WidBar.
# Lancé par Installer.cmd ; « -Uninstall » le retire (Desinstaller.cmd).
param([switch]$Uninstall)

$ErrorActionPreference = 'Stop'
$name = 'Mede2026.SportsCounterWidget'
$dest = Join-Path $env:LOCALAPPDATA 'SportsCounterWidBar'

function Say($fr, $en) {
    if ((Get-Culture).TwoLetterISOLanguageName -eq 'fr') { Write-Host $fr } else { Write-Host $en }
}

# L'ancienne version d'abord (les fichiers sont remplacés juste après).
Get-AppxPackage -Name $name | ForEach-Object { Remove-AppxPackage -Package $_.PackageFullName }

if ($Uninstall) {
    if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
    Say 'Widget Sports Counter retiré.' 'Sports Counter widget removed.'
    exit 0
}

# Un paquet « déplié » ne s'installe qu'en mode développeur.
$unlock = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock' -ErrorAction SilentlyContinue
if ($unlock.AllowDevelopmentWithoutDevLicense -ne 1) {
    Say "Il faut d'abord activer le Mode développeur :" 'Developer Mode must be turned on first:'
    Say '  Paramètres > Système > Espace développeurs > Mode développeur : Activé' '  Settings > System > For developers > Developer Mode: On'
    Say 'Puis relance Installer.cmd.' 'Then run Installer.cmd again.'
    Start-Process 'ms-settings:developers'
    exit 1
}

$src = Join-Path $PSScriptRoot 'widget'
if (-not (Test-Path (Join-Path $src 'AppxManifest.xml'))) {
    throw "Dossier « widget » introuvable à côté de ce script."
}

# Le Windows App Runtime et les VCLibs (fournis par Microsoft, d'habitude déjà
# là avec WidBar) : installés s'ils manquent, sans erreur s'ils y sont déjà.
Get-ChildItem (Join-Path $PSScriptRoot 'dependances') -Filter *.*x -ErrorAction SilentlyContinue | ForEach-Object {
    try { Add-AppxPackage -Path $_.FullName -ErrorAction Stop } catch { }
}

# Le paquet doit rester à sa place : on le copie dans un dossier fixe.
if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
Copy-Item $src $dest -Recurse
Add-AppxPackage -Register (Join-Path $dest 'AppxManifest.xml') -ForceUpdateFromAnyVersion

Say '✅ Widget installé ! Ouvre WidBar, puis glisse « Sports Counter » sur la barre des tâches.' '✅ Widget installed! Open WidBar, then drag “Sports Counter” onto the taskbar.'
Say "Garde l'app Sports Counter ouverte : c'est elle qui donne les scores au widget." 'Keep the Sports Counter app running: it feeds the widget its scores.'
