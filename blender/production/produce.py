"""Resume production from verified, final-size PNGs. No existing public take is edited."""
from pathlib import Path
import sys,os,hashlib,subprocess,ctypes,time,json,re,shutil,statistics,msvcrt
from PIL import Image
base=Path(__file__).resolve().parent
project=base.parents[1]
logs=project/'work/production/logs'
logs.mkdir(parents=True,exist_ok=True)
frames=base/'frames'
frames.mkdir(exist_ok=True)
exe=Path(r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe')
blend=base/'gautam_showroom.blend'
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
revision=digest(blend)
take='gallery-'+revision[:10]
stage=base/take
avc='avc-'+revision[:10]+'-v1'
encoded=base/avc
video_release=project/'public/showroom'/avc
live=project/'public/showroom'/take
count=301
progress=logs/'progress.json'
def write_json(path,obj):
    tmp=path.with_suffix('.writing')
    tmp.write_text(json.dumps(obj,indent=2),encoding='utf8');tmp.replace(path)
def check(path,dimensions):
    with Image.open(path) as im:
        if im.size!=dimensions:raise ValueError(str(path)+' has incorrect dimensions')
        im.load()
        if im.getextrema()[0][1]-im.getextrema()[0][0]<25:raise ValueError(str(path)+' empty image')
def package(i):
    name=f'{i:03}'
    master=frames/(name+'.png')
    check(master,(1920,1080))
    entry={'frame':i,'png':digest(master)}
    for variant,w in [('hd',1920),('small',1280)]:
        folder=stage/variant;folder.mkdir(exist_ok=True,parents=True)
        path=folder/(name+'.webp')
        if not path.exists() or path.stat().st_mtime_ns<master.stat().st_mtime_ns:
            tmp=folder/'writing.webp'
            with Image.open(master) as source:
                picture=source if w==1920 else source.resize((1280,720),Image.Resampling.LANCZOS)
                picture.save(tmp,format='WEBP',quality=92,method=5)
            check(tmp,(w,w*9//16));tmp.replace(path)
        check(path,(w,w*9//16))
        entry[variant]=digest(path)
        entry[variant+'Bytes']=path.stat().st_size
    # Independently seekable AVC keyframes for hardware-capable desktops.
    # Encode from the lossless master, never from the smaller WebP.
    folder=video_release if video_release.exists() else encoded
    folder.mkdir(exist_ok=True,parents=True)
    path=folder/(name+'.h264')
    if not path.exists() or path.stat().st_mtime_ns<master.stat().st_mtime_ns:
        if folder==video_release:raise RuntimeError('Invalid immutable video directory')
        tmp=folder/'writing.h264'
        subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-threads','1','-i',str(master),
          '-c:v','libx264','-threads','2','-crf','17','-preset','fast','-g','1','-bf','0',
          '-profile:v','high','-level','4.0','-pix_fmt','yuv420p','-f','h264',str(tmp)],check=True)
        subprocess.run(['ffmpeg','-nostdin','-xerror','-loglevel','error','-threads','1','-i',str(tmp),
                        '-frames:v','1','-f','null','-'],check=True)
        tmp.replace(path)
    if not path.read_bytes().startswith(bytes.fromhex('0000000167641028')):raise ValueError('Wrong AVC profile')
    entry['avc']=digest(path)
    entry['avcBytes']=path.stat().st_size
    return entry
def sample():
    mem=(ctypes.c_ulonglong*8)();mem[0]=64
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem))
    result=subprocess.run(['nvidia-smi','--query-gpu=memory.used,utilization.gpu,temperature.gpu','--format=csv,noheader,nounits'],capture_output=True,text=True)
    with (logs/'render.csv').open('a') as f:
        print(int(time.time()),mem[1]//1048576,mem[2]//1048576,result.stdout.strip().replace(' ',''),sep=',',file=f)
def run():
    lock=(logs/'batch.lock').open('a+b')
    lock.seek(0);msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
    if live.exists():
        manifest=json.loads((live/'manifest.json').read_text())
        if manifest['scene']!=revision or len(manifest['frames'])!=count:raise ValueError('Release conflict')
        print('Already packaged',live);return
    source=frames/'source.json'
    if source.exists() and json.loads(source.read_text())['scene']!=revision:raise ValueError('Move the previous local take to a backup folder first')
    write_json(source,{'scene':revision,'samples':128,'width':1920,'height':1080,'quality':92})
    done={}
    def sync(status):
        for i in range(1,count+1):
            if i not in done and (frames/f'{i:03}.png').exists():
                done[i]=package(i)
                print('Verified',i,'total',len(done),'of',count,flush=True)
        write_json(progress,{'status':status,'take':take,'verified':len(done),'total':count,'lastCheck':int(time.time()),'frames':sorted(done)})
    # A separate foreground run may already be completing the first hero shots.
    if '--after' in sys.argv:
        pid=int(sys.argv[sys.argv.index('--after')+1])
        kernel=ctypes.WinDLL('kernel32',use_last_error=True)
        kernel.OpenProcess.restype=ctypes.c_void_p
        handle=kernel.OpenProcess(0x100000,False,pid)
        if handle:
            while kernel.WaitForSingleObject(ctypes.c_void_p(handle),5000)==258:
                sample();sync('rendering anchors')
            kernel.CloseHandle(ctypes.c_void_p(handle))
    sync('preparing')
    for attempt in range(3):
        todo=[str(i) for i in dict.fromkeys([40,55,135,216,232,121,*range(1,count+1)]) if i not in done]
        if not todo:break
        if (frames/'PAUSE').exists():sync('paused');return
        if digest(blend)!=revision:raise RuntimeError('The edited file needs its own revision')
        if shutil.disk_usage(base).free<2*1024**3:raise RuntimeError('Insufficient space')
        args=[str(exe),'-b','--factory-startup','--disable-autoexec',str(blend),'--debug-cycles','--python-exit-code','1','-P',str(base/'render.py'),'--',str(frames),'1920','128',*todo]
        with (logs/('sequence-'+str(int(time.time()))+'.log')).open('wb') as f:
            job=subprocess.Popen(args,creationflags=subprocess.BELOW_NORMAL_PRIORITY_CLASS,stdout=f,stderr=subprocess.STDOUT,cwd=project,env=dict(os.environ,CPU_DENOISE=str(int(attempt>0))))
            while job.poll() is None:
                sample();sync('rendering')
                try:job.wait(timeout=7)
                except subprocess.TimeoutExpired:pass
        sync('checking')
        if job.returncode:time.sleep(12)
    if (frames/'PAUSE').exists():sync('paused');return
    if len(done)!=count:raise RuntimeError('Incomplete renders')
    times={}
    for path in [logs/'keyframes.log',*sorted(logs.glob('sequence-*.log'))]:
        if not path.exists():continue
        traced=False
        for line in path.read_text(encoding='utf8',errors='replace').splitlines():
            if 'Path tracing on: NVIDIA GeForce RTX 3050 Laptop GPU (OptiX)' in line:traced=True
            if line.startswith('COMPLETE '):
                _,index,secs=line.split()
                if traced:times[int(index)]=float(secs)
                traced=False
    if set(times)!=set(done):raise RuntimeError('Missing device evidence, inspect render logs')
    ordered=[done[i] for i in range(1,count+1)]
    for variant in ['hd','small']:
        if len({x[variant] for x in ordered})!=count:raise RuntimeError('Duplicate frames')
        for i,row in enumerate(ordered,1):
            if digest(stage/variant/f'{i:03}.webp')!=row[variant]:raise RuntimeError('Invalid frame')
    for entry in json.loads((project/'work/production/original/frames.json').read_text(encoding='utf-8-sig')):
        if digest(project/entry['file'])!=entry['Hash'].lower():raise RuntimeError('An original frame changed')
    write_json(stage/'manifest.json',{'scene':revision,'count':count,'samples':128,'adaptive':True,'quality':92,'frames':ordered})
    write_json(logs/'timings.json',{'seconds':times,'total':sum(times.values()),'median':statistics.median(times.values())})
    if not video_release.exists():encoded.rename(video_release)
    stage.rename(live)
    sync('verified')
    print('Complete',live)
if __name__=='__main__':run()

