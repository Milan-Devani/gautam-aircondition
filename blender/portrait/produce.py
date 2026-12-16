"""Resume native Cycles rendering and encode web tiers. Does not deploy."""
import argparse, datetime, hashlib, json, os, subprocess, time
from pathlib import Path
from PIL import Image, features

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUTPUT=ROOT/'public/showroom'
LOG=ROOT/'work/portrait'
FIRST=[1,97,104,182,232,265,301,37,55,71,121,135,157,216,247]
ORDER=FIRST+[n for n in range(1,302) if n not in FIRST]
def sha(data):return hashlib.sha256(data).hexdigest()
def atomic(path,data):
    tmp=path.with_suffix(path.suffix+'.tmp')
    tmp.write_bytes(data)
    tmp.replace(path)
def encode(profile,partial=False):
    assert features.check("webp")
    source=HERE/profile
    spec=json.loads((source/'source.json').read_text())
    assert spec['camera']==sha((HERE/'render.py').read_bytes())
    assert (spec['width'],spec['height'],spec['samples'])==((1080,1920,128) if profile=='master' else (360,640,6))
    levels=[360,540,720,900,1080] if profile=='master' else [360]
    key=sha((spec['camera']+sha(Path(__file__).read_bytes())+profile).encode())[:16]
    name=f'portrait-{profile}-{key}'
    target=OUTPUT/name
    for w in levels:(target/str(w)).mkdir(exist_ok=True,parents=True)
    manifest=dict(**spec,folder=name,levels=levels,quality=92,frames=[])
    for i in range(1,302):
        frame=source/f'{i:03}.png'
        if not frame.exists():
            if partial:continue
            raise RuntimeError(f'Missing camera stop {i}')
        record={'index':i,'tiers':{}}
        with Image.open(frame) as pic:
            if pic.size!=(spec['width'],spec['height']):raise ValueError(frame)
            for w in levels:
                h=w*16//9
                out=target/str(w)/f'{i:03}.webp'
                if not out.exists() or frame.stat().st_mtime>out.stat().st_mtime:
                    tmp=out.with_suffix('.part')
                    resized=pic if w==pic.width else pic.resize((w,h),Image.Resampling.LANCZOS)
                    resized.save(tmp,'WEBP',quality=92,method=4)
                    tmp.replace(out)
                with Image.open(out) as check:
                    check.load()
                    assert check.size==(w,h)
                data=out.read_bytes()
                record['tiers'][w]=[len(data),sha(data)]
        manifest['frames'].append(record)
    if len(manifest['frames'])!=301:
        print('Staged',len(manifest['frames']),'frames, no release',flush=True)
        return
    catalog=json.dumps(manifest,separators=(',',':')).encode()
    atomic(target/'manifest.json',catalog)
    index=json.dumps(dict(folder=name,sha256=sha(catalog)),indent=2).encode()
    atomic(OUTPUT/f'portrait-{profile}.json',index)
    print(name,'verified all 301 stops',levels,flush=True)
def render(profile):
    LOG.mkdir(parents=True,exist_ok=True)
    blender=os.getenv('BLENDER_EXE',r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe')
    for attempt in range(3):
        if (HERE/'PAUSE').exists():return False
        pending=[str(n) for n in ORDER if not (HERE/profile/f'{n:03}.png').is_file()]
        if not pending:return True
        stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
        log=LOG/f'{profile}-{stamp}.log'
        print(len(pending),'remaining',log,flush=True)
        env=os.environ.copy()
        if attempt:env['CPU_DENOISE']='1'
        with log.open('xb') as record:
            job=subprocess.run([blender,'-b','--factory-startup','--disable-autoexec',
                str(HERE.parent/'atelier/gautam_showroom_atelier.blend'),'--debug-cycles',
                '--python-exit-code','1','-P',str(HERE/'render.py'),'--',profile,*pending],
                cwd=ROOT,env=env,stdout=record,stderr=subprocess.STDOUT)
        if job.returncode==0:return not (HERE/'PAUSE').exists()
        if attempt<2:time.sleep(25)
    raise RuntimeError('Cycles stopped. Inspect the most recent log.')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('profile',choices=['master','draft'])
    parser.add_argument('--encode-only',action='store_true')
    parser.add_argument('--partial',action='store_true')
    args=parser.parse_args()
    if args.encode_only or render(args.profile):encode(args.profile,args.partial)

