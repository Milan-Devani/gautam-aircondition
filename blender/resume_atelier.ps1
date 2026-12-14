# Run in PowerShell from the project. Wait for the render and then package it.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$cmds = Get-CimInstance Win32_Process -Filter "Name='python.exe' OR Name='blender.exe'" | Where-Object { $_.CommandLine -match 'render_atelier|finish_atelier|gautam_showroom_atelier' }
if ($cmds) {throw "A showroom job is already running."}
if (Test-Path -LiteralPath 'blender/atelier/frames/PAUSE') {throw 'Render paused.'}
@'
from pathlib import Path
import re
from PIL import Image
files = list(Path('blender/atelier/frames').glob('???.png'))
for f in files:
    with Image.open(f) as im:
        if im.size != (1920,1080):
            raise ValueError(f)
        im.verify()
logs = set(int(i) for l in Path('work/atelier').glob('cycles-*.log') for i in re.findall(r'^COMPLETE (\d+) ',l.read_text(encoding='utf-8',errors='replace'),re.M))
if logs != {int(f.stem) for f in files}:
    raise ValueError('Frame numbers differ from the Cycles logs')
print(len(files), 'completed frames verified')
'@ | python -
if ($LASTEXITCODE -ne 0) {throw 'Check frame integrity before resuming'}
$py = (Get-Command python.exe).Source
if ((Get-ChildItem -LiteralPath 'blender/atelier/frames' -Filter '???.png').Count -eq 301) {
    python -u blender/finish_atelier.py
    if ($LASTEXITCODE -ne 0) {throw 'See work/atelier for the stage logs.'}
    return
}
$tag = Get-Date -Format 'yyyyMMdd-HHmmss'
$renderer = Start-Process -FilePath $py -ArgumentList @('-u','blender/render_atelier.py') -WindowStyle Hidden -WorkingDirectory (Get-Location).Path -RedirectStandardOutput "work/atelier/resume-$tag.log" -RedirectStandardError "work/atelier/resume-$tag.err" -PassThru
"Render $($renderer.Id) Run $tag"
if (!$renderer.HasExited) {
    python -u blender/finish_atelier.py --after-pid $renderer.Id
} else {
    python -u blender/finish_atelier.py
}
if ($LASTEXITCODE -ne 0) {throw 'See work/atelier for the stage logs.'}
