"""Assemble the front entry, original approved interior, and seekable web files.

Run from the project root after the OptiX pass. Existing releases are read-only.
"""
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import struct
import subprocess

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WEB = ROOT / "public/showroom"
BASE = "gallery-fcfcfc7dfa"
FIRST_INDOOR = 38
COUNT = 301
LOGS = sorted((ROOT / "work/front/logs").glob("optix*.log"))
CHECKS = ROOT / "work/front/checks.json"


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def read(file):
    return json.loads(file.read_text(encoding="utf-8-sig"))


def write(file, value):
    file.write_text(json.dumps(value, indent=2) + "\n", encoding="utf-8")


def master(i):
    return (HERE if i < FIRST_INDOOR else HERE.parent / "production") / "frames" / f"{i:03}.png"


def validate_frames():
    scene = digest(HERE / "gautam_showroom_front.blend")
    original = read(WEB / BASE / "manifest.json")
    require(original["scene"] == digest(HERE.parent / "production/gautam_showroom.blend"), "Changed production scene")
    require(len(original["frames"]) == COUNT and original["samples"] == 128 and original["quality"] == 92, "Source settings")
    times = {}
    for path in LOGS:
        log = path.read_bytes()
        text = log.decode("utf-16" if log[:2] == b"\xff\xfe" else "utf-8", errors="replace")
        completed = re.findall(r"^COMPLETE (\d+) ([.0-9]+)", text, re.M)
        if completed:
            require("128 1920" in text and "Path tracing on: NVIDIA GeForce RTX 3050 Laptop GPU (OptiX)" in text, path)
            times.update({int(i): float(t) for i, t in completed})
    require(sorted(times) == list(range(1, FIRST_INDOOR)), "Incomplete production render")
    hashes = [digest(master(i)) for i in range(1, COUNT+1)]
    require(len(set(hashes)) == COUNT, "Duplicate master")
    old = read(ROOT/"work/production/original/frames.json")
    require(len(old) == COUNT*2, "Incomplete original inventory")
    for item in old:
        require(digest(ROOT/item["file"]) == item["Hash"].lower(), item["file"])
    for frame in original["frames"]:
        i = frame["frame"]
        require(digest(HERE.parent / "production/frames" / f"{i:03}.png") == frame["png"], i)
        if i >= FIRST_INDOOR:
            require(hashes[i-1] == frame["png"], i)
        for size in ("hd", "small"):
            require(digest(WEB/BASE/size/f"{i:03}.webp") == frame[size], (size, i))
    return original, scene, hashes, times


def encode_seek(i):
    return subprocess.check_output([
        "ffmpeg", "-nostdin", "-loglevel", "error", "-threads", "1", "-i", str(master(i)),
        "-c:v", "libx264", "-threads", "2", "-preset", "medium", "-crf", "19",
        "-g", "1", "-bf", "0", "-profile:v", "high", "-level", "4.0",
        "-pix_fmt", "yuv420p", "-frames:v", "1", "-f", "h264", "pipe:1"
    ])


def assemble():
    original, scene, hashes, times = validate_frames()
    name = "front-" + scene[:10]
    release = WEB / name
    packets = WEB / (name + "-g6b")
    base_packets = WEB / (BASE + "-g6b")
    src_index = read(base_packets / "index.json")
    require(src_index["scene"] == original["scene"] and src_index["crf"] == 19, "Wrong AVC source")
    stage = HERE / "staging" / name
    seek = HERE / "staging" / packets.name
    require(not release.exists() and not packets.exists(), "Immutable release already exists")
    seek.mkdir(parents=True, exist_ok=True)
    sizes = {"hd": (1920, 1080), "small": (1280, 720)}
    for size in sizes:
        (stage / size).mkdir(parents=True, exist_ok=True)
    frames = []
    for i in range(1, COUNT+1):
        frame = {"frame": i, "png": hashes[i-1]}
        asset = f"{i:03}.webp"
        avc = seek / f"{i:03}.h264"
        if i < FIRST_INDOOR:
            with Image.open(master(i)) as source:
                require(source.size == sizes["hd"], master(i))
                for size, dims in sizes.items():
                    picture = source if size == "hd" else source.resize(dims, Image.Resampling.LANCZOS)
                    picture.save(stage/size/asset, format="WEBP", quality=92, method=5)
            avc.write_bytes(encode_seek(i))
        else:
            for size in sizes:
                shutil.copyfile(WEB/BASE/size/asset, stage/size/asset)
            shutil.copyfile(base_packets/avc.name, avc)
        require(avc.read_bytes().startswith(bytes.fromhex("0000000167641028")), avc)
        for size, dims in sizes.items():
            with Image.open(stage/size/asset) as image:
                require(image.format == "WEBP" and image.size == dims, image.filename)
                if i < FIRST_INDOOR:
                    image.load()
        for kind in ("hd", "small", "avc"):
            file = avc if kind == "avc" else stage/kind/asset
            frame[kind] = digest(file)
            frame[kind+"Bytes"] = file.stat().st_size
            if i >= FIRST_INDOOR and kind != "avc":
                require(frame[kind] == original["frames"][i-1][kind], (kind, i))
        frames.append(frame)
        if i % 10 == 0 and i < FIRST_INDOOR or i % 100 == 0:
            print("Checked frame", i, flush=True)
    for key in ("hd", "small", "avc"):
        require(len(set(f[key] for f in frames)) == COUNT, "Duplicate " + key)
    groups = {}
    for first in range(2, COUNT+1, 6):
        parts = [(seek / f"{i:03}.h264").read_bytes() for i in range(first, first+6)]
        file = seek / f"{first:03}.bin"
        file.write_bytes(struct.pack("<6I", *map(len, parts)) + b"".join(parts))
        groups[file.name] = digest(file)
        if first >= FIRST_INDOOR:
            require(groups[file.name] == src_index["groups"][file.name] == digest(base_packets / file.name), file)
        else:
            subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-xerror", "-threads", "1",
                            "-f", "h264", "-i", "pipe:0", "-f", "null", "-"], input=b"".join(parts), check=True)
    manifest = dict(scene=scene, baseScene=original["scene"], firstUnchanged=FIRST_INDOOR,
                    count=COUNT, quality=92, adaptive=True, samples=128, frames=frames)
    write(stage/"manifest.json", manifest)
    write(seek/"index.json", dict(scene=scene, crf=19, first=2, last=COUNT, groups=groups))
    checks = dict(release=name, scene=scene, renderSeconds=times, totalSeconds=round(sum(times.values()), 3),
                  uniqueMasters=len(set(hashes)), originalWebPChecked=COUNT*2, galleryWebPChecked=COUNT*2,
                  unchanged=COUNT-FIRST_INDOOR+1, packs=len(groups), logSha256={log.name: digest(log) for log in LOGS})
    # Publish the new immutable URLs only after all sources and pairs passed.
    seek.rename(packets)
    stage.rename(release)
    write(CHECKS, checks)
    print(name, "verified", COUNT, "unique frames and", len(groups), "packs", flush=True)


if __name__ == "__main__":
    assemble()
