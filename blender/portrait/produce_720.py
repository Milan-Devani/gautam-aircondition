"""Resume all 301 portrait frames and publish a verified 720p local release."""
import argparse
import ctypes
import datetime
import hashlib
import json
import os
from pathlib import Path
import subprocess
import time
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = HERE / 'mobile720'
LOG = ROOT / 'work/portrait'
PUBLIC = ROOT / 'public/showroom'
def sha(data):
    return hashlib.sha256(data).hexdigest()
def atomic(path, data):
    temp = path.with_suffix(path.suffix + '.tmp')
    temp.write_bytes(data)
    temp.replace(path)
def initialize():
    OUT.mkdir(exist_ok=True)
    LOG.mkdir(parents=True, exist_ok=True)
    original = json.loads((HERE / 'master/source.json').read_text())
    assert original == dict(camera=sha((HERE/'render.py').read_bytes()),
                            width=1080, height=1920, samples=128, count=301)
    spec = dict(camera=original['camera'], scene=sha((HERE/'gautam_portrait.blend').read_bytes()),
                renderer=sha((HERE/'render_720.py').read_bytes()),
                width=720, height=1280, samples=128, count=301)
    path = OUT / 'source.json'
    if path.exists():
        assert json.loads(path.read_text()) == spec, 'Source changed; use a new output directory'
    else:
        atomic(path, json.dumps(spec, indent=2).encode())
    # These are completed 128-sample renders from the very same camera.
    # Keep the originals intact and record which frames are downsampled.
    imported = []
    for i in range(1,302):
        source, dest = HERE/'master'/f'{i:03}.png', OUT/f'{i:03}.png'
        if not dest.exists() and source.exists():
            with Image.open(source) as image:
                image.load()
                assert image.size == (1080,1920)
                image.resize((720,1280),Image.Resampling.LANCZOS).save(OUT/'importing.png')
            (OUT/'importing.png').replace(dest)
            imported.append(dict(frame=i, source_sha256=sha(source.read_bytes())))
    if imported:
        with (OUT/'reused.jsonl').open('a') as log:
            for record in imported:
                log.write(json.dumps(record)+'\n')
    return spec
def render():
    blender=os.getenv('BLENDER_EXE',r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe')
    pending=[]
    for i in range(1,302):
        file=OUT/f'{i:03}.png'
        if file.exists():
            with Image.open(file) as image:
                image.load()
                assert image.size==(720,1280), file
        else:
            pending.append(str(i))
    attempt=0
    while pending:
        if (HERE/'PAUSE').exists():
            return False
        # Recycle persistent Cycles state periodically on the 8 GB laptop.
        batch=pending[:8]
        stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
        logfile=LOG/f'mobile720-{stamp}.log'
        print(f'{len(pending)} frames remaining; Cycles log: {logfile}',flush=True)
        env=os.environ.copy()
        if attempt:
            env['CPU_DENOISE']='1'
        with logfile.open('xb') as log:
            job=subprocess.run([blender,'-b','--factory-startup','--disable-autoexec',
                str(HERE/'gautam_portrait.blend'),'--debug-cycles','--python-exit-code','1',
                '-t','4','-P',str(HERE/'pace_720.py'),
                '-P',str(HERE/'render_720.py'),'--',*batch],
                cwd=ROOT,env=env,stdout=log,stderr=subprocess.STDOUT)
        if (HERE/'PAUSE').exists():
            return False
        pending=[i for i in pending if not (OUT/f'{int(i):03}.png').exists()]
        if job.returncode or any(i in pending for i in batch):
            attempt+=1
            print(f'Blender exited {job.returncode}; attempt {attempt}/3',flush=True)
            if attempt>=3:
                raise RuntimeError('Render failed; inspect Cycles logs before publishing')
        else:
            attempt=0
        if pending:
            time.sleep(10)
    return True
def encode(spec):
    identity=sha((json.dumps(spec,sort_keys=True)+sha(Path(__file__).read_bytes())).encode())[:16]
    name=f'portrait-mobile720-{identity}'
    folder=PUBLIC/name
    (folder/'720').mkdir(exist_ok=True,parents=True)
    manifest=dict(**spec, folder=name, levels=[720], quality=92, frames=[])
    for i in range(1,302):
        dest=folder/'720'/f'{i:03}.webp'
        source=OUT/f'{i:03}.png'
        with Image.open(source) as pic:
            pic.load()
            assert pic.size==(720,1280)
            if not dest.exists() or source.stat().st_mtime>dest.stat().st_mtime:
                pic.save(dest.with_suffix('.part'),'WEBP',quality=92,method=4)
                dest.with_suffix('.part').replace(dest)
        with Image.open(dest) as pic:
            pic.load()
            assert pic.size==(720,1280)
        data=dest.read_bytes()
        manifest['frames'].append(dict(index=i,tiers={'720':[len(data),sha(data)]}))
    catalog=json.dumps(manifest,separators=(',',':')).encode()
    atomic(folder/'manifest.json',catalog)
    atomic(PUBLIC/'portrait-mobile720.json',json.dumps(dict(folder=name,sha256=sha(catalog)),indent=2).encode())
    print(f'READY {name}: verified 301 frames, 720 x 1280, WebP quality 92',flush=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--encode-only',action='store_true')
    args=parser.parse_args()
    # Inhibit idle sleep only while this explicit render job is active.
    # The original sleep behavior is restored automatically on exit.
    if os.name=='nt':
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)
    try:
        spec=initialize()
        if args.encode_only or render():
            encode(spec)
    finally:
        if os.name=='nt':
            ctypes.windll.kernel32.SetThreadExecutionState(0x80000000)
