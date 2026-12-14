"""Make a local review movie from the same 301 full resolution masters."""
from pathlib import Path
import json
import subprocess
from assemble import ROOT, WEB, CHECKS, COUNT, master, digest

out = ROOT / "work/front/Gautam-front-1080p.mp4"
take = json.loads(CHECKS.read_text())["release"]
frames = json.loads((WEB/take/"manifest.json").read_text())["frames"]
tmp = out.with_suffix(".partial.mp4")
with subprocess.Popen([
    "ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-threads", "1",
    "-f", "image2pipe", "-framerate", "30", "-vcodec", "png", "-i", "pipe:0",
    "-filter_threads", "1", "-c:v", "libx264", "-threads", "2", "-preset", "fast",
    "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(tmp),
], stdin=subprocess.PIPE) as ff:
    for frame in frames:
        file = master(frame["frame"])
        if digest(file) != frame["png"]:
            raise ValueError(file)
        ff.stdin.write(file.read_bytes())
    ff.stdin.close()
    if ff.wait() != 0:
        raise RuntimeError("Movie encoding failed")
result = subprocess.check_output(["ffprobe", "-loglevel", "error", "-select_streams", "v",
    "-show_entries", "stream=width,height,nb_frames,r_frame_rate,duration", "-of", "json", str(tmp)])
stream = json.loads(result)["streams"][0]
if (stream["width"], stream["height"], int(stream["nb_frames"]), stream["r_frame_rate"]) != (1920, 1080, COUNT, "30/1"):
    raise ValueError(stream)
tmp.replace(out)
print(out, stream, flush=True)
