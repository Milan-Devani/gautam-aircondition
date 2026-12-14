"""Launch: python blender/review/render.py <take> <width> <samples> <threshold> gpu|cpu <frames...>"""
import os,sys,time,json,subprocess,ctypes,struct
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parent
if __name__=='__main__' and '--' not in sys.argv:
    label,width,samples,threshold,device,*shots=sys.argv[1:]
    assert label.isidentifier() and shots and device in ['cpu','gpu']
    from PIL import Image
    def valid(f):
        try:
            with Image.open(here/'masters'/label/(f+'.png')) as im:
                im.load()
                return im.size==(int(width),int(width)*9//16)
        except (OSError,ValueError): return False
    todo=[f for f in shots if not valid(f)]
    if not todo: print('Verified existing frames');sys.exit()
    exe=r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
    start=time.monotonic()
    logs=here/'logs'
    with (logs/(label+'.log')).open('a') as log,(logs/(label+'.csv')).open('a') as stats:
        job=subprocess.Popen([exe,'-b','--factory-startup','--disable-autoexec',str(root/'gautam_showroom_review.blend'),
            '--debug-cycles','--python-exit-code','1','-P',str(Path(__file__).resolve()),'--',label,width,samples,threshold,*todo],
            stdout=log,stderr=subprocess.STDOUT,env=dict(os.environ,GAUTAM_GPU_DENOISE='1' if device=='gpu' else '0'))
        while job.poll() is None:
            mem=(ctypes.c_ulonglong*8)()
            mem[0]=64
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem))
            used=subprocess.check_output(['nvidia-smi','--query-gpu=memory.used','--format=csv,noheader,nounits'],text=True)
            print(round(time.monotonic()-start,2),int(used.strip()),mem[1]//1048576,mem[2]//1048576,sep=',',file=stats,flush=True)
            time.sleep(2)
    if job.returncode: print((logs/(label+'.log')).read_text(errors='replace')[-1100:]);sys.exit(job.returncode)
    assert all(valid(f) for f in shots)
    print(label,len(todo),'verified',round(time.monotonic()-start,1),'seconds')
else:
    import bpy
    sys.path.insert(0,str(root))
    import configure_cycles
    label,width,samples,threshold,*shots=sys.argv[sys.argv.index('--')+1:]
    out=here/'masters'/label
    out.mkdir(exist_ok=True)
    s=bpy.context.scene
    c=s.cycles
    cam=s.camera
    configure_cycles.configure()
    missing=[f for f in bpy.utils.blend_paths(absolute=True) if f and not Path(f).exists()]
    print('MISSING',missing,flush=True)
    c.samples=int(samples)
    c.adaptive_threshold=float(threshold)
    c.sample_clamp_indirect=8
    c.max_bounces=9
    c.diffuse_bounces=4
    c.glossy_bounces=4
    c.tile_size=1024
    if label in ('proof','high','final') or label.startswith('clip'):
        c.tile_size=2048
        s.world.cycles.sampling_method='MANUAL'
        s.world.cycles.sample_map_resolution=1024
    if label in ('low','host','control'):
        s.world.cycles.sampling_method='AUTOMATIC'
    if label=='control':
        c.max_bounces,c.diffuse_bounces,c.glossy_bounces,c.tile_size=12,5,6,2048
    s.render.resolution_x=int(width)
    s.render.resolution_y=int(width)*9//16
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.render.image_settings.color_depth='8'
    s.render.image_settings.compression=18
    s.render.use_persistent_data=label.startswith('clip')
    for shot in shots:
        start=time.monotonic()
        detail=shot.isalpha()
        f=60 if detail else float(shot)
        s.frame_set(int(f),subframe=f-int(f))
        s.camera=bpy.data.objects['Detail '+shot] if detail else cam
        tmp=out/'partial.png'
        s.render.filepath=str(tmp)
        if 'FINISHED' not in bpy.ops.render.render(write_still=True): raise RuntimeError(shot)
        tmp.replace(out/(shot+'.png'))
        print('PROOF',label,shot,width,samples,threshold,c.denoising_use_gpu,round(time.monotonic()-start,3),flush=True)
