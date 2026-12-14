# Run from the project root after starting the isolated production build.
param([string]$Label = 'release', [switch]$Original)
$ErrorActionPreference = 'Stop'
if ($Label -notmatch '^[a-z0-9-]+$') { throw 'Use a short alphanumeric label.' }
Set-Location -LiteralPath (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$logs = Join-Path (Get-Location).Path 'work\production\logs'
New-Item -ItemType Directory -Path $logs -Force | Out-Null
$url = 'http://127.0.0.1:3421/'
$env:BROWSER_CHANNEL = 'msedge'
$env:EXPECT_GALLERY = if ($Original) { '0' } else { '1' }
$env:SHARPNESS_REPORT = "$Label-sharp"
$take = if ($Original) { 'full-fd48e48297' } elseif ($env:EXPECT_TOUR) { $env:EXPECT_TOUR } else { 'front-16a5cd8e79' }
$page = Invoke-WebRequest -UseBasicParsing $url -TimeoutSec 30
if (!$page.Content.Contains('data-take="' + $take + '"')) { throw 'Wrong build on port 3421.' }
function Invoke-ShowroomCheck([string]$Name, [string[]]$Params) {
    Write-Output "$(Get-Date -Format o) $Name"
    & node @Params *> "$logs\$Label-$Name.log"
    if ($LASTEXITCODE -ne 0) { throw "Check failed ($Name). See $Label-$Name.log." }
}
Invoke-ShowroomCheck 'wheel' @('tests/showroom-wheel.cjs',$Label,$url)
Invoke-ShowroomCheck 'motion' @('tests/showroom-motion.cjs',$url)
if ($take.StartsWith('front-')) { Invoke-ShowroomCheck 'front' @('tests/showroom-front.cjs',$url) }
Invoke-ShowroomCheck 'profile' @('work/scroll/profile.cjs',$Label,$url,'desktop')
Invoke-ShowroomCheck 'input' @('tests/showroom-scroll.cjs',$Label,$url,'desktop','mobile','tablet','slow')
Invoke-ShowroomCheck 'sharpness' @('tests/showroom-sharpness.cjs',$url)
Invoke-ShowroomCheck 'gallery' @('tests/showroom-gallery.cjs',$url,$Label)
Invoke-ShowroomCheck 'navigation' @('tests/showroom-verify.cjs',$url)
Invoke-ShowroomCheck 'report' @('tests/showroom-report.cjs',$Label)
Get-Content "$logs\$Label-report.log"
