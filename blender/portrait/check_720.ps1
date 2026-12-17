# Wait for the requested render, then validate the complete mobile release.
# This does not deploy: inspect the images and timing reports before publishing.
param([int]$RenderProcessId, [int]$Port = 3472)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Resolve-Path (Join-Path $PSScriptRoot '../..'))
$logRoot = 'work/portrait'
function Write-CheckStatus([string]$Message) {
  "$(Get-Date -Format o) $Message" | Add-Content "$logRoot/mobile720-checks.log"
}
function Invoke-Check([string]$Name,[string]$Tool,[string[]]$Arguments) {
  Write-CheckStatus "Starting $Name"
  & $Tool @Arguments *> "$logRoot/mobile720-$Name.log"
  if ($LASTEXITCODE -ne 0) { throw "Failed $Name. See work/portrait/mobile720-$Name.log" }
  Write-CheckStatus "Passed $Name"
}
try {
  Write-CheckStatus 'Waiting for the full 301-frame render and encoder'
  $deadline = (Get-Date).AddHours(6)
  while ($RenderProcessId -and (Get-Process -Id $RenderProcessId -ErrorAction SilentlyContinue)) {
    if ((Get-Date) -gt $deadline) { throw 'Render wait timed out; the existing site is unchanged' }
    Start-Sleep -Seconds 15
  }
  if (!(Test-Path -LiteralPath 'public/showroom/portrait-mobile720.json')) {
    throw 'Render stopped without a complete portrait release; the existing site is unchanged'
  }
  $env:NEXT_BUILD_DIR = '.next-smart720'
  $env:NEXT_TELEMETRY_DISABLED = '1'
  $env:LOW_MEMORY_BUILD = '1'
  $env:PORTRAIT_PREVIEW = ''
  $env:EXPECT_GALLERY = '1'
  $env:EXPECT_TOUR = 'front-16a5cd8e79'
  $env:TEST_PUBLIC_TOUR = '1'
  $env:BROWSER_CHANNEL = 'chrome'
  $env:QA_ENGINE = 'chromium'
  if (!$env:PLAYWRIGHT_CORE) {
    $env:PLAYWRIGHT_CORE = Join-Path $env:TEMP 'gautam-redesign-browser/node_modules/playwright-core'
  }
  if (!(Test-Path -LiteralPath $env:PLAYWRIGHT_CORE)) { throw 'Browser test library is missing' }
  Invoke-Check 'assets' 'node' @('--test','tests/showroom-portrait720.cjs','tests/showroom-stream.cjs')
  try {
    Invoke-Check 'build' 'npm.cmd' @('run','build')
  } catch {
    if (!(Select-String -LiteralPath "$logRoot/mobile720-build.log" -Pattern 'fonts.googleapis.com|fonts.gstatic.com|Failed to fetch.*font' -Quiet)) { throw }
    Write-CheckStatus 'Retrying with the existing cached Google font files for the local build'
    $env:NEXT_FONT_GOOGLE_MOCKED_RESPONSES = (Resolve-Path -LiteralPath 'work/production/cached-fonts.cjs').Path
    Invoke-Check 'build-cached' 'npm.cmd' @('run','build')
  }
  $origin = "http://127.0.0.1:$Port/"
  $server = Start-Process -WindowStyle Hidden -FilePath 'node' -ArgumentList @('node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',$Port) -PassThru -RedirectStandardOutput "$logRoot/mobile720-server.log" -RedirectStandardError "$logRoot/mobile720-server-errors.log"
  $server.Id | Set-Content -LiteralPath "$logRoot/mobile720-server.pid"
  $available = $false
  for ($i=0; $i -lt 45; $i++) {
    if ($server.HasExited) { throw 'Production preview failed to start' }
    try {
      $response=Invoke-WebRequest -UseBasicParsing -Uri $origin -TimeoutSec 5
      if ($response.Content.Contains('portrait-mobile720-')) {$available=$true;break}
    } catch { Start-Sleep -Seconds 2 }
  }
  if (!$available) { throw 'Production build did not select the new portrait release' }
  Invoke-Check 'views' 'node' @('tests/showroom-portrait.cjs',$origin,'mobile720-views','views')
  Invoke-Check 'frames' 'node' @('tests/showroom-portrait.cjs',$origin,'mobile720-frames','frames')
  Invoke-Check 'performance' 'node' @('tests/showroom-portrait.cjs',$origin,'mobile720-performance','performance')
  Invoke-Check 'resilience' 'node' @('tests/showroom-portrait-resilience.cjs',$origin,'mobile720-resilience')
  Invoke-Check 'phone' 'node' @('tests/showroom-phone.cjs','portrait720',$origin)
  $env:SHARPNESS_REPORT = 'mobile720-sharpness'
  foreach ($test in 'front','verify','intro','sharpness') {
    Invoke-Check $test 'node' @("tests/showroom-$test.cjs",$origin)
  }
  Invoke-Check 'wheel' 'node' @('tests/showroom-wheel.cjs','mobile720',$origin)
  $receipt = @{
    completedAt = (Get-Date -Format o)
    origin = $origin
    release = (Get-Content -LiteralPath 'public/showroom/portrait-mobile720.json' -Raw | ConvertFrom-Json)
    desktopManifest = (Get-FileHash -LiteralPath 'public/showroom/front-16a5cd8e79/manifest.json' -Algorithm SHA256).Hash
    result = 'Functional checks passed; inspect visual output and performance measurements before publishing'
  }
  $receipt | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath "$logRoot/mobile720-ready.json"
  Write-CheckStatus 'Local checks passed. Preview is available; deployment has not started.'
} catch {
  Write-CheckStatus $_.Exception.Message
  throw
}
