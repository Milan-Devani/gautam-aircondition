"""Independent release integrity and render telemetry check. Read-only except for audit.json."""
from pathlib import Path
from hashlib import sha256
from statistics import median
from PIL import Image
import csv,json

base=Path(__file__).resolve().parent
project=base.parents[1]
logs=project/'work/production/logs'
public=project/'public/showroom'
def digest(path):
    return sha256(path.read_bytes()).hexdigest()
def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))
def require(ok, reason):
    if not ok:
        raise ValueError(reason)

scene=digest(base/'gautam_showroom.blend')
release=public/('gallery-'+scene[:10])
avc=public/('avc-'+scene[:10]+'-v1')
info=read(release/'manifest.json')
require((info['scene'],info['count'],info['quality'],info['samples'])==(scene,301,92,128),'wrong take')
require(len(info['frames'])==301,'length')
assets=read(base/'asset_manifest.json')
for entry in assets['files']:
    path=base/entry['file']
    require(entry['sha256']==digest(path),str(path))
logo=base/'marks/gautam.png'
require(digest(logo)==digest(project/'public/images/brand/gautam-official.png'),'logo mismatch')
with Image.open(logo) as im:
    require(im.mode=='RGBA' and im.getextrema()[-1]==(0,255),'logo alpha')
originals=read(project/'work/production/original/frames.json')
require(len(originals)==602 and len(set(x['file'] for x in originals))==602,'originals')
for row in originals:
    require(digest(project/row['file'])==row['Hash'].lower(),row['file'])
stats={}
for variant,folder,ext,size in [('hd',release/'hd','webp',(1920,1080)),('small',release/'small','webp',(1280,720)),
                               ('avc',avc,'h264',None),('png',base/'frames','png',(1920,1080))]:
    paths=sorted(folder.glob('*.'+ext))
    require(len(paths)==301,variant)
    hashes=set()
    for i,path in enumerate(paths,1):
        row=info['frames'][i-1]
        require(path.stem==f'{i:03}' and row['frame']==i,str(path))
        current=digest(path)
        require(current==row[variant] and current not in hashes,str(path))
        hashes.add(current)
        if size:
            with Image.open(path) as im:
                require(im.size==size and im.format.lower()==ext,str(path))
        else:
            with path.open('rb') as f:
                require(f.read(8).hex()=='0000000167641028',str(path))
    stats[variant]={'unique':len(hashes),'bytes':sum(p.stat().st_size for p in paths)}
timings=read(logs/'timings.json')
require(set(map(int,timings['seconds']))==set(range(1,302)),'missing timings')
evidence={}
for file in [logs/'keyframes.log',*sorted(logs.glob('sequence-*.log'))]:
    optix=False
    gpu_denoise=False
    with file.open(encoding='utf8',errors='replace') as f:
        for line in f:
            if line.startswith('PRODUCTION '):
                gpu_denoise='GPU denoise True' in line
            if 'Path tracing on:' in line:
                optix='NVIDIA GeForce RTX 3050 Laptop GPU (OptiX)' in line
            if line.startswith('COMPLETE '):
                _,index,seconds=line.split()
                if optix:
                    require(float(seconds)==timings['seconds'][index],index)
                    evidence[int(index)]=gpu_denoise
                optix=False
require(len(evidence)==301,'missing device evidence')
samples=[]
with (logs/'render.csv').open() as f:
    for row in csv.reader(f):
        if len(row)==6:
            samples.append(list(map(float,row)))
seconds=list(timings['seconds'].values())
report={'scene':scene,'assets':stats,'originalsVerified':len(originals),'logo':digest(logo),
        'optixFrames':len(evidence),'gpuDenoiseRequested':sum(evidence.values()),
        'durationSeconds':{'min':min(seconds),'median':median(seconds),'max':max(seconds),'total':round(sum(seconds),3)},
        'measurements':len(samples),'peakDeviceMiB':max(x[3] for x in samples),
        'peakTemperatureC':max(x[5] for x in samples),'minAvailableSystemMiB':min(x[2] for x in samples),
        'maxUsedSystemMiB':max(x[1]-x[2] for x in samples)}
(logs/'audit.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
print(json.dumps(report))
