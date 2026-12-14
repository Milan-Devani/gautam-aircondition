"""One-shot local handoff. Wait for the renderer, package, and build a separate preview."""
from datetime import datetime
from html import escape
import argparse
import ctypes
import json
import os
from pathlib import Path
import subprocess
import sys

from render_atelier import FRAMES, OUT, ROOT, SETTINGS
from package_atelier import NAME, WEB, check

MOVIE = OUT / "Gautam-showroom-1080p.mp4"
PROGRESS = OUT / "production.html"
CHAPTERS = {1:"Street elevation", 37:"Entrance", 55:"Main gallery", 71:"Reception",
            97:"Split AC wall", 121:"Consultation", 135:"Floor standing", 157:"Split AC",
            182:"Inside the unit", 216:"Airflow", 232:"Ducted", 247:"Ceiling cassette",
            265:"Condenser", 301:"Lounge"}


def status(label, refresh=True):
    files = sorted(FRAMES.glob("???.png"))
    count, total = len(files), SETTINGS["count"]
    stamps = sorted(f.stat().st_mtime for f in files)
    timing = ""
    if len(stamps) >= 10 and count < total and refresh:
        intervals = [b-a for a,b in zip(stamps, stamps[1:]) if 0 < b-a < 360]
        if intervals:
            seconds = int(sum(intervals)/len(intervals) * (total-count))
            timing = f" · About {seconds//3600} h {seconds//60%60:02} min of rendering left at the average pace"
    now = datetime.now().strftime("%d %b %Y · %H:%M:%S")
    tiles = "".join(f'<figure><a href="{f.as_uri()}"><img src="{f.as_uri()}" alt="{CHAPTERS[int(f.stem)]}"></a>'
                    f'<figcaption>{f.stem} &nbsp; {CHAPTERS[int(f.stem)]}</figcaption></figure>'
                    for f in files if int(f.stem) in CHAPTERS)
    reload_tag = '<meta http-equiv="refresh" content="45">' if refresh else ""
    tmp = PROGRESS.with_suffix(".tmp")
    tmp.write_text(f"""<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">{reload_tag}
    <title>{count} / {total} · Gautam showroom</title>
    <style>
    *{{box-sizing:border-box}}body{{margin:5vw auto;padding:0 5vw;max-width:1450px;background:#10171e;color:#fff;font:16px/1.6 'Segoe UI',sans-serif}}
    small{{text-transform:uppercase;letter-spacing:.13em;color:#85cef1;font-weight:600}}
    h1{{font-size:clamp(28px,4vw,58px);line-height:1.18;margin:.6em 0;letter-spacing:-.035em}}
    p,figcaption{{color:#bdc9cf}}progress{{width:100%;accent-color:#59c6ff;height:14px}}
    main{{margin-top:32px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:22px}}
    img{{display:block;width:100%;aspect-ratio:16/9}}figure{{margin:0}}figcaption{{margin-top:.45em;font-size:14px}}a{{color:#85cef1}}
    </style><small>Gautam Air Condition &nbsp; / &nbsp; 1080p production</small>
    <h1>{count} of {total} frames rendered</h1><progress max="{total}" value="{count}"></progress>
    <p>{escape(label)}{timing}<br>Updated {now}</p><main>{tiles}</main></html>""", encoding="utf-8")
    try:
        tmp.replace(PROGRESS)
    except PermissionError:
        print("Report open for editing. Will refresh on next update.",flush=True)


def wait_for_job(pid):
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.OpenProcess.restype = ctypes.c_void_p
    kernel.WaitForSingleObject.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
    kernel.CloseHandle.argtypes = [ctypes.c_void_p]
    handle = kernel.OpenProcess(0x100000, False, pid)
    if not handle:
        raise ctypes.WinError(ctypes.get_last_error())
    try:
        while True:
            status("Rendering in Blender Cycles")
            state = kernel.WaitForSingleObject(handle, 30000)
            if state == 0:
                break
            check(state == 258, "Process wait failed")
    finally:
        kernel.CloseHandle(handle)


def run(label, log, cmd, env=None):
    print(datetime.now(), label, flush=True)
    status(label)
    with (OUT / log).open("a",encoding="utf-8") as fp:
        subprocess.run(cmd, cwd=ROOT, check=True, env=env, stdout=fp, stderr=subprocess.STDOUT)


def finish():
    check(len(list(FRAMES.glob("???.png"))) == SETTINGS["count"], "Render paused or incomplete")
    if not (WEB / NAME / "manifest.json").exists():
        run("Checking frames and encoding the website files","pack.log",
            [sys.executable, "-u", str(ROOT / "blender/package_atelier.py")])
    check(json.loads((OUT/"release.json").read_text())["take"] == NAME, "Missing packaging report")
    if not MOVIE.exists():
        partial = MOVIE.with_suffix(".partial.mp4")
        run("Encoding the standalone 30 fps preview","movie.log",[
            "ffmpeg","-nostdin","-loglevel","error","-y","-threads","1","-framerate","30",
            "-start_number","1","-i",str(FRAMES/"%03d.png"),"-frames:v","301","-filter_threads","1",
            "-c:v","libx264","-threads","2","-crf","16","-preset","fast","-pix_fmt","yuv420p",
            "-movflags","+faststart",str(partial)])
        partial.rename(MOVIE)
    data = subprocess.check_output(["ffprobe","-v","error","-show_entries",
        "stream=nb_frames,width,height,duration,r_frame_rate","-of","json",str(MOVIE)])
    info = json.loads(data)["streams"][0]
    check((info["width"], info["height"], int(info["nb_frames"])) == (1920,1080,301), "Invalid preview")
    (OUT/"movie.json").write_bytes(data)
    env = dict(os.environ, NEXT_TELEMETRY_DISABLED="1", NEXT_BUILD_DIR=".next-atelier",
               LOW_MEMORY_BUILD="1", SHOWROOM_REVIEW="1", NODE_OPTIONS="--max-old-space-size=1536")
    font = ROOT/"work/production/cached-fonts.cjs"
    if font.exists() and (ROOT/".next-gallery/static/css").exists():
        env["NEXT_FONT_GOOGLE_MOCKED_RESPONSES"] = str(font)
    run("Building the isolated website preview","build-atelier.log",
        ["node","node_modules/next/dist/bin/next","build"],env)
    built = ROOT / ".next-atelier/server/app/index.html"
    check(f'data-take="{NAME}"' in built.read_text(encoding="utf-8"),"Check website edition")
    status("Local preview built. Browser testing and website switch are separate steps.",False)
    print(datetime.now(), "Ready for browser verification",flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--after-pid", type=int, help="Windows renderer parent process for this pass")
    args = parser.parse_args()
    try:
        if args.after_pid:
            wait_for_job(args.after_pid)
        finish()
    except Exception as error:
        status(f"Stopped before website switch. {error}",False)
        raise
