# Resume the isolated portrait pass. Run from the repository root.
# The pause flag is checked between frames. No public deployment is performed.
param([int]$Port = 3468)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Resolve-Path (Join-Path $PSScriptRoot '../..'))
$folder = 'work/portrait'
New-Item -Path $folder -ItemType Directory -Force | Out-Null
function Write-PortraitStatus([string]$Message) {
  "$(Get-Date -Format o) $Message" | Add-Content "$folder/production.log"
}
function Invoke-PortraitStep([string]$Name,[string]$Tool,[string[]]$Arguments) {
  Write-PortraitStatus "Starting $Name"
  & $Tool @Arguments *> "$folder/$Name.log"
  if ($LASTEXITCODE -ne 0) {throw "Failed $Name. See $folder/$Name.log"}
  Write-PortraitStatus "Passed $Name"
}
try {
  Invoke-PortraitStep 'master-run' 'python' @('-u','blender/portrait/produce.py','master')
  if (Test-Path -LiteralPath 'blender/portrait/PAUSE') {Write-PortraitStatus 'Paused';exit 0}
  if (!(Test-Path public/showroom/portrait-master.json)) {throw 'Missing portrait release manifest'}
  $env:NEXT_BUILD_DIR='.next-smart-master'
  $env:NEXT_TELEMETRY_DISABLED='1'
  $env:LOW_MEMORY_BUILD='1'
  $env:PORTRAIT_PREVIEW=''
  $env:EXPECT_GALLERY='1'
  $env:EXPECT_TOUR='front-16a5cd8e79'
  $env:TEST_PUBLIC_TOUR='1'
  $env:BROWSER_CHANNEL='chrome'
  Invoke-PortraitStep 'master-build' 'npm.cmd' @('run','build')
  Invoke-PortraitStep 'master-packets' 'node' @('--test','tests/showroom-stream.cjs')
  $origin="http://127.0.0.1:$Port/"
  $server=Start-Process -WindowStyle Hidden -FilePath 'node' -ArgumentList @('node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',$Port) -PassThru -RedirectStandardOutput "$folder/master-server.log" -RedirectStandardError "$folder/master-server-errors.log"
  try {
    $up=$false
    for ($i=0;$i -lt 45;$i++){
      if ($server.HasExited) {throw 'Preview server unavailable'}
      try {
        $response=Invoke-WebRequest -UseBasicParsing -Uri $origin -TimeoutSec 5
        if ($response.Content.Contains('portrait-master-')) {$up=$true;break}
      }catch{Start-Sleep -Seconds 2}
    }
    if (!$up) {throw 'Portrait release did not start'}
    foreach($mode in 'views','performance','frames'){
      Invoke-PortraitStep "master-$mode" 'node' @('tests/showroom-portrait.cjs',$origin,"master-$mode",$mode)
    }
    Invoke-PortraitStep 'master-resilience' 'node' @('tests/showroom-portrait-resilience.cjs',$origin,'master-resilience')
    foreach($test in 'intro','motion','sharpness','front','verify','recovery'){
      Invoke-PortraitStep "master-$test" 'node' @("tests/showroom-$test.cjs",$origin)
    }
    foreach($test in 'phone','wheel'){
      Invoke-PortraitStep "master-$test" 'node' @("tests/showroom-$test.cjs",'master',$origin)
    }
    Write-PortraitStatus 'Production checks passed. Review the images and measured timings before deployment.'
  } finally {
    if (!$server.HasExited) {Stop-Process -Id $server.Id}
  }
} catch {
  Write-PortraitStatus $_.Exception.Message
  throw
}
