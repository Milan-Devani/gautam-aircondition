"""Resumable 1080p pass for the new scene. No changes to the front or gallery masters."""
import datetime as dt
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from time import sleep

ROOT = Path(__file__).resolve().parents[1]
SCENE = ROOT / "blender/atelier/gautam_showroom_atelier.blend"
SHA = "16a5cd8e7933757a25e8e2e8e9ed3e5a84ef50d713683e3095a9e260d9f9bfbe"
FRAMES = SCENE.parent / "frames"
OUT = ROOT / "work/atelier"
SETTINGS = dict(scene=SHA, samples=128, width=1920, height=1080, count=301, quality=92)
BLENDER = Path(r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")
FIRST = [1,71,182,97,157,216,247,265,301,37,55,121,135,232]

def main():
    if hashlib.sha256(SCENE.read_bytes()).hexdigest() != SHA:
        raise ValueError("Unexpected scene revision")
    OUT.mkdir(parents=True, exist_ok=True)
    FRAMES.mkdir(parents=True, exist_ok=True)
    spec = FRAMES / "source.json"
    if spec.exists():
        if json.loads(spec.read_text()) != SETTINGS:
            raise ValueError("Different existing frame set")
    elif any(FRAMES.glob("???.png")):
        raise ValueError("Unversioned frame set")
    else:
        spec.write_text(json.dumps(SETTINGS,indent=2))
    order = FIRST + [i for i in range(1,302) if i not in FIRST]
    for attempt in range(3):
        pending = [str(i) for i in order if not (FRAMES/f"{i:03}.png").exists()]
        if not pending:
            print("301 complete",flush=True)
            return
        if (FRAMES/"PAUSE").exists():
            print("Paused between frames", flush=True)
            return
        stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
        path = OUT/f"cycles-{stamp}.log"
        print(len(pending),"remaining",path,flush=True)
        with path.open("xb") as log:
            job = subprocess.run([
                str(BLENDER), "-b","--factory-startup","--disable-autoexec",str(SCENE),
                "--debug-cycles","--python-exit-code","1",
                "--python-expr","import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)",
                "-P", str(ROOT/"blender/production/render.py"), "--", str(FRAMES),"1920","128", *pending
            ],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT)
        if job.returncode and attempt < 2:
            print("Blender exited",job.returncode,"retrying missing frames",flush=True)
            sleep(40)
    if not (FRAMES/"PAUSE").exists() and len(list(FRAMES.glob("???.png"))) != 301:
        sys.exit("See last Cycles log")
if __name__ == "__main__":
    main()
