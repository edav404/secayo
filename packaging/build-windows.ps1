[CmdletBinding()]
param(
    [string]$Version = '0.1.0',
    [string]$OutputDirectory = 'artifacts',
    [switch]$SkipWebBuild
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$projectRoot = Split-Path $PSScriptRoot -Parent
$outputRoot = [IO.Path]::GetFullPath((Join-Path $projectRoot $OutputDirectory))
$packagePath = Join-Path $outputRoot 'pqrs-monitor-windows-amd64'
$archivePath = Join-Path $outputRoot 'pqrs-monitor-windows-amd64.zip'

if (Test-Path $packagePath) { throw "Ya existe $packagePath. Usa otro OutputDirectory para conservar el paquete anterior." }
if (Test-Path $archivePath) { throw "Ya existe $archivePath. Usa otro OutputDirectory para conservar el archivo anterior." }
New-Item -ItemType Directory -Path $packagePath -Force | Out-Null

function Invoke-Checked {
    param([string]$Command, [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command terminó con código $LASTEXITCODE" }
}

Push-Location $projectRoot
$previousGoos = $env:GOOS
$previousGoarch = $env:GOARCH
$previousCgo = $env:CGO_ENABLED
try {
    if (-not $SkipWebBuild) {
        Invoke-Checked 'npm.cmd' @('ci')
        Invoke-Checked 'npm.cmd' @('test')
        Invoke-Checked 'npm.cmd' @('run', 'build')
    }
    if (-not (Test-Path 'dist/index.html')) { throw 'Falta dist/index.html. Compila la web antes de empaquetar.' }
    $env:GOOS = 'windows'
    $env:GOARCH = 'amd64'
    $env:CGO_ENABLED = '0'
    Push-Location 'monitor'
    try {
        Invoke-Checked 'go' @('test', './...')
        Invoke-Checked 'go' @('build', '-trimpath', '-ldflags=-s -w', '-o', (Join-Path $packagePath 'pqrs-monitor.exe'), '.')
    } finally { Pop-Location }
    Copy-Item -LiteralPath 'dist' -Destination $packagePath -Recurse
    Copy-Item -LiteralPath 'packaging/LEEME.txt','LICENSE' -Destination $packagePath
    Set-Content -LiteralPath (Join-Path $packagePath 'VERSION.txt') -Value $Version -Encoding utf8
    Compress-Archive -LiteralPath $packagePath -DestinationPath $archivePath
    Write-Output "Paquete: $archivePath"
} finally {
    $env:GOOS = $previousGoos
    $env:GOARCH = $previousGoarch
    $env:CGO_ENABLED = $previousCgo
    Pop-Location
}
