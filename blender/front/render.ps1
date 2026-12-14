# Resume the front approach only. Run locally in PowerShell.
param([string]$Blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe')
$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
Push-Location -LiteralPath $project
try {
    $scene = 'blender/front/gautam_showroom_front.blend'
    if (!(Test-Path -LiteralPath $scene)) { throw 'Open or build the front scene first.' }
    $expected = '909aa73dc4cc21c63a00d997e5343b767383ca655de0a313987791c0d1f19e41'
    if ((Get-FileHash -LiteralPath $scene).Hash -ne $expected) {
        throw 'The camera edition changed. Use a new frame folder and release identifier for a changed scene.'
    }
    $pending = @(1..37 | Where-Object { !(Test-Path -LiteralPath ('blender/front/frames/{0:000}.png' -f $_)) })
    if ($pending.Count -eq 0) { Write-Output 'All 37 approach images are present.'; return }
    New-Item -ItemType Directory -Path 'work/front/logs' -Force | Out-Null
    $out = 'work/front/logs/optix-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log'
    # Request idle-sleep prevention for this Blender process only.
    & $Blender -b --factory-startup --disable-autoexec $scene --debug-cycles --python-exit-code 1 `
        --python-expr "import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)" `
        -P 'blender/production/render.py' -- 'blender/front/frames' 1920 128 @pending *> $out
    if ($LASTEXITCODE -ne 0) { throw "Render interrupted. See $out and resume after checking the problem." }
    Write-Output "Render log saved to $out"
} finally {
    Pop-Location
}
