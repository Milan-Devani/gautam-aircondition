"""Package six independent 1080p AVC frames per download, with an individual seek alternative."""
import json,hashlib,struct,subprocess
from pathlib import Path
base=Path(__file__).resolve().parent
public=base.parents[1]/'public/showroom'
def pack():
    manifest=json.loads((public/'gallery-fcfcfc7dfa/manifest.json').read_text())
    stage=base/'avc-groups-v2'
    release=public/'gallery-fcfcfc7dfa-g6b'
    if not release.exists():
        stage.mkdir(exist_ok=True)
    directory=release if release.exists() else stage
    sizes=[]
    groups={}
    for first in range(2,302,6):
        chunks=[]
        for n in range(first,first+6):
            master=base/'frames'/f'{n:03}.png'
            if hashlib.sha256(master.read_bytes()).hexdigest()!=manifest['frames'][n-1]['png']:
                raise ValueError(n)
            single=directory/f'{n:03}.h264'
            if not single.exists() and not release.exists():
                buf=subprocess.check_output(['ffmpeg','-nostdin','-loglevel','error','-threads','1','-i',str(master),
                    '-c:v','libx264','-threads','2','-preset','medium','-crf','19','-g','1','-bf','0',
                    '-profile:v','high','-level','4.0','-pix_fmt','yuv420p','-frames:v','1','-f','h264','pipe:1'])
                single.write_bytes(buf)
            buf=single.read_bytes()
            if not buf.startswith(bytes.fromhex('0000000167641028')): raise ValueError(n)
            chunks.append(buf)
        data=struct.pack('<6I',*map(len,chunks))+b''.join(chunks)
        sizes.append(len(data))
        name=f'{first:03}.bin'
        target=directory/name
        if not release.exists():
            subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-xerror','-threads','1','-f','h264',
                            '-i','pipe:0','-f','null','-'],input=b''.join(chunks),check=True)
            target.write_bytes(data)
        if target.read_bytes()!=data:
            raise ValueError(name)
        groups[name]=hashlib.sha256(data).hexdigest()
        if len(sizes)%10==0: print('Checked',len(sizes),'groups',flush=True)
    record={'scene':manifest['scene'],'crf':19,'first':2,'last':301,'groups':groups}
    if not release.exists():
        (stage/'index.json').write_text(json.dumps(record,indent=2)+'\n')
        stage.rename(release)
    elif record!=json.loads((release/'index.json').read_text()):raise ValueError('Stale groups')
    print(len(sizes),'batches verified',sum(sizes),'bytes')
if __name__=='__main__':
    pack()
