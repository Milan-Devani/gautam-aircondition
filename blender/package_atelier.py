"""Verify the whole OptiX run and publish a self-contained, versioned local tour."""
from hashlib import sha256
from pathlib import Path
import json
import re
import struct
import subprocess

from PIL import Image
from render_atelier import ROOT, OUT, SETTINGS, FRAMES, SCENE, SHA

NAME = "front-" + SHA[:10]
PACKETS = NAME + "-g6b"
WEB = ROOT / "public/showroom"
STAGE = SCENE.parent / "staging"
N = SETTINGS["count"]


def check(condition, message):
    if not condition:
        raise ValueError(message)


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def write_json(path, data):
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def validate():
    check(digest(SCENE) == SHA and json.loads((FRAMES/"source.json").read_text()) == SETTINGS, "Check camera revision")
    times = {}
    logs = {}
    for log in sorted(OUT.glob("cycles-*.log")):
        text = log.read_text(encoding="utf-8",errors="replace")
        records = re.findall(r"^COMPLETE ([0-9]+) ([.0-9]+)",text,re.M)
        if records:
            check("128 1920 " in text and "Path tracing on: NVIDIA GeForce RTX 3050 Laptop GPU (OptiX)" in text, log)
            times.update({int(i): float(t) for i,t in records})
            logs[log.name] = digest(log)
    check(sorted(times) == list(range(1,N+1)), "Incomplete render logs")
    check(len(list(FRAMES.glob("???.png"))) == N, "Incomplete render folder")
    front = WEB/"front-909aa73dc4"
    before = json.loads((front/"manifest.json").read_text())
    for frame in before["frames"]:
        i = frame["frame"]
        for size in ("hd","small"):
            check(digest(front/size/f"{i:03}.webp") == frame[size], "Changed archived front frame " + str(i))
    return {"completed": len(times), "renderSeconds": times, "totalSeconds": round(sum(times.values()),3),
            "logHashes": logs, "scene": SHA, "take": NAME}


def webp(source, out, dims):
    if source.size != dims:
        source = source.resize(dims, Image.Resampling.LANCZOS)
    source.save(out,format="WEBP",quality=SETTINGS["quality"],method=5)
    with Image.open(out) as test:
        test.load()
        check(test.size == dims and test.format == "WEBP", out)


def avc(source, out):
    subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-y","-threads","1","-i",str(source),
                    "-c:v","libx264","-threads","2","-preset","medium","-crf","19","-g","1","-bf","0",
                    "-profile:v","high","-level","4.0","-pix_fmt","yuv420p","-frames:v","1","-f","h264",str(out)],
                   check=True)
    check(out.read_bytes().startswith(bytes.fromhex("0000000167641028")), out)


def main():
    report = validate()
    final = WEB/NAME
    packets = WEB/PACKETS
    stage = STAGE/NAME
    seek = STAGE/PACKETS
    check(not final.exists(), "Do not overwrite an existing edition")
    seek.mkdir(parents=True, exist_ok=True)
    for name in ("hd","small"):
        (stage/name).mkdir(parents=True,exist_ok=True)
    frames, groups = [], {}
    for i in range(1,N+1):
        name = f"{i:03}"
        master = FRAMES/(name+".png")
        record = {"frame": i,"png":digest(master)}
        outputs = {"hd":stage/"hd"/(name+".webp"),"small":stage/"small"/(name+".webp"),"avc":seek/(name+".h264")}
        with Image.open(master) as image:
            check(image.format == "PNG" and image.size == (1920,1080),master)
            image.load()
            webp(image,outputs["hd"],(1920,1080))
            webp(image,outputs["small"],(1280,720))
        avc(master,outputs["avc"])
        for key,out in outputs.items():
            record[key] = digest(out)
            record[key+"Bytes"] = out.stat().st_size
        frames.append(record)
        if i%20 == 0:
            print("Checked",i,flush=True)
    for kind in ("png","hd","small","avc"):
        check(len({item[kind] for item in frames}) == N,"Duplicate "+kind)
    for i in range(2,N+1,6):
        parts=[(seek/f"{f:03}.h264").read_bytes() for f in range(i,i+6)]
        data=b"".join(parts)
        subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-xerror","-threads","1",
                        "-f","h264","-i","pipe:0","-f","null","-"],input=data,check=True)
        out=seek/f"{i:03}.bin"
        out.write_bytes(struct.pack("<6I", *map(len,parts)) + data)
        groups[out.name]=digest(out)
    report["bytes"]={name:sum(row[name+"Bytes"] for row in frames) for name in ("hd","small","avc")}
    report["packets"]=len(groups)
    write_json(stage/"manifest.json",dict(**SETTINGS,adaptive=True,frames=frames))
    write_json(seek/"index.json",dict(scene=SHA,crf=19,first=2,last=N,groups=groups))
    if packets.exists():
        check(all((packets/file.name).exists() and digest(file)==digest(packets/file.name)
                  for file in seek.iterdir()), "A different packet set already exists")
    else:
        seek.rename(packets)
    stage.rename(final)
    write_json(OUT/"release.json",report)
    print("Published locally",NAME,report["completed"],"frames", report["bytes"],flush=True)


if __name__ == "__main__":
    main()
