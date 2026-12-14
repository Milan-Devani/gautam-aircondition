# Run against a local production build with SHOWROOM_REVIEW=1.
# PLAYWRIGHT_CORE can point at a working playwright-core installation.
param(
    [string]$BaseUrl = 'http://127.0.0.1:3000/',
    [string]$Channel = 'msedge',
    [string]$LighthouseCli = '',
    [switch]$Extended
)
$ErrorActionPreference = 'Stop'
$endpoint = [uri]$BaseUrl
if (-not $endpoint.IsLoopback -or $endpoint.Scheme -notin 'http','https') { throw 'Use a local showroom URL' }
$BaseUrl = $BaseUrl.TrimEnd('/') + '/'
$previousChannel = $env:BROWSER_CHANNEL
$previousRate = $env:REALTIME
$previousSteps = $env:CHECK_STEPS
$failures = [System.Collections.Generic.List[string]]::new()
function Invoke-ShowroomCheck([string]$LogName,[string[]]$NodeArguments) {
    Write-Output "Running $LogName"
    & node @NodeArguments *> "work/scroll/logs/$LogName.log"
    if ($LASTEXITCODE -ne 0) {
        $failures.Add($LogName)
        Get-Content "work/scroll/logs/$LogName.log" -Tail 10
    }
}
Push-Location (Join-Path $PSScriptRoot '../..')
try {
    New-Item -ItemType Directory -Force -Path 'work/scroll/logs' | Out-Null
    $env:BROWSER_CHANNEL = $Channel
    $env:REALTIME = $null
    $env:CHECK_STEPS = '1'
    Invoke-ShowroomCheck 'decode-site' @('work/scroll/decode-check.cjs',$BaseUrl)
    Invoke-ShowroomCheck 'wheel-site' @('tests/showroom-wheel.cjs','site',$BaseUrl)
    Invoke-ShowroomCheck 'input-site' @('tests/showroom-scroll.cjs','site',$BaseUrl,'slow','desktop','mobile','tablet')
    Invoke-ShowroomCheck 'site' @('work/scroll/profile.cjs','site',$BaseUrl,'desktop')
    Invoke-ShowroomCheck 'trace' @('work/scroll/trace.cjs',$BaseUrl)
    Invoke-ShowroomCheck 'sharp-site' @('tests/showroom-sharpness.cjs',$BaseUrl)
    Invoke-ShowroomCheck 'interaction' @('work/scroll/interaction.cjs',$BaseUrl)
    if ($Extended) {
        $env:REALTIME = '1'
        Invoke-ShowroomCheck 'site-pace' @('work/scroll/profile.cjs','site-pace',$BaseUrl,'desktop')
        $env:REALTIME = $null
    }
    $env:BROWSER_CHANNEL = $null
    Invoke-ShowroomCheck 'wheel-site-standard' @('tests/showroom-wheel.cjs','site-standard',$BaseUrl)
    Invoke-ShowroomCheck 'site-standard' @('work/scroll/profile.cjs','site-standard',$BaseUrl,'desktop')
    Invoke-ShowroomCheck 'verify-site' @('tests/showroom-verify.cjs',$BaseUrl)
    if ($LighthouseCli) {
        Invoke-ShowroomCheck 'lh-site' @($LighthouseCli,$BaseUrl,'--only-categories=performance,accessibility','--preset=desktop','--output=json','--output-path=./work/scroll/logs/lh-site.json','--chrome-flags=--headless --no-first-run','--quiet')
    }
    Invoke-ShowroomCheck 'summary' @('work/scroll/summarize.cjs')
    if ($failures.Count) { throw "Failed checks in work/scroll/logs — $($failures -join ', ')" }
} finally {
    $env:BROWSER_CHANNEL = $previousChannel
    $env:REALTIME = $previousRate
    $env:CHECK_STEPS = $previousSteps
    Pop-Location
}
