"""Background Blender renderer. Writes each frame atomically and leaves immutable drafts intact."""
from pathlib import Path
import sys,os,time,json
import bpy
home=Path(__file__).resolve().parent
sys.path.insert(0,str(home.parent/'refinement'))
from configure_cycles import configure
s=bpy.context.scene
extra=sys.argv[sys.argv.index('--')+1:]
folder=Path(extra[0]).resolve()
folder.mkdir(exist_ok=True,parents=True)
width=int(extra[1])
samples=int(extra[2])
assert s.camera.name.startswith('03') and s.frame_end==301
assert not [f for f in bpy.utils.blend_paths(absolute=True) if f and not Path(f).exists()]
configure()
s.render.use_persistent_data=True
s.render.resolution_x=width;s.render.resolution_y=width*9//16
s.cycles.samples=samples;s.cycles.adaptive_min_samples=min(12,samples//2)
s.cycles.adaptive_threshold=.024
s.cycles.max_bounces=8;s.cycles.diffuse_bounces=3;s.cycles.glossy_bounces=4
s.cycles.sample_clamp_indirect=9;s.cycles.tile_size=2048
s.cycles.denoising_use_gpu=os.getenv('CPU_DENOISE')!='1'
print('PRODUCTION',s.camera.name,s.cycles.samples,width,s.cycles.adaptive_threshold,'GPU denoise',s.cycles.denoising_use_gpu,flush=True)
def yield_gpu():
    # Let the laptop recover between full-size frames. Keep the device driver
    # in charge of its own clocks. The brief wait also allows web encoding.
    if width < 1920: return
    import ctypes,subprocess
    for _ in range(6):
        if (folder/'PAUSE').exists():return
        time.sleep(2)
        mem=(ctypes.c_ulonglong*8)();mem[0]=64
        ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem))
        try:
            temp=float(subprocess.check_output(['nvidia-smi','--query-gpu=temperature.gpu','--format=csv,noheader,nounits'],text=True,timeout=4).strip())
        except (ValueError,subprocess.SubprocessError):temp=0
        if temp < 79 and mem[2] > 190*1048576:return

for arg in extra[3:]:
    f=int(arg);assert 1<=f<=301
    target=folder/('%03d.png'%f)
    if target.is_file():continue
    if (folder/'PAUSE').exists():break
    s.frame_set(f);start=time.monotonic()
    tmp=folder/'writing.png'
    s.render.filepath=str(tmp)
    if 'FINISHED' not in bpy.ops.render.render(write_still=True):raise RuntimeError(f)
    tmp.replace(target)
    print('COMPLETE',f,round(time.monotonic()-start,3),flush=True)
    yield_gpu()

