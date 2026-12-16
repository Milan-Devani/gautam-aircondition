"""Native 9:16 Cycles pass from the published Atelier set. Run in Blender."""
from pathlib import Path
import bpy
import hashlib, math, os, sys, time, json
DIR = Path(__file__).resolve().parent
SOURCE = DIR.parent / "atelier" / "gautam_showroom_atelier.blend"
assert Path(bpy.data.filepath).resolve() == SOURCE.resolve()
assert hashlib.sha256(SOURCE.read_bytes()).hexdigest()=="16a5cd8e7933757a25e8e2e8e9ed3e5a84ef50d713683e3095a9e260d9f9bfbe"
sys.path.insert(0, str(DIR.parent / "refinement"))
from configure_cycles import configure

# Frame, eye, target, focal length on a 36 mm vertical gate.
# Land on each piece of equipment independently. Keep the aisle clear at
# the moving doors and back off the casing for the open panel and pipes.
SHOTS = [
 (1,(0,-12.35,2.15),(0,.1,2.65),21.6),
 (13,(0,-9.05,1.99),(0,.1,2.47),22.6),
 (24,(0,-5.38,1.77),(0,.62,2.14),23.5),
 (33,(-.085,-2.42,1.62),(-.03,4.8,1.77),22.2),
 (41,(0,-.39,1.54),(0,10.9,1.55),21.5),
 (54,(.33,3.65,1.53),(-.15,12.8,1.68),24.8),
 (68,(.52,7.05,1.45),(-.19,13.2,1.68),28.3),
 (75,(.58,7.49,1.5),(.15,13.4,1.7),27.8),
 (85,(-.25,7.44,1.57),(3.89,9.74,1.64),22.5),
 (97,(-2.22,6.87,1.58),(3.84,6.96,1.67),15.2),
 (104,(-2.15,6.56,1.64),(3.88,6.85,1.72),15.3),
 (120,(-.1,6.64,1.54),(-.06,13.2,1.61),23.5),
 (135,(.12,7.73,1.34),(-3.7,9.74,1.17),31.2),
 (145,(-.72,7.99,1.56),(-3.73,7.88,1.76),27.2),
 (157,(-1.82,7.87,1.79),(-3.79,7.55,2.02),21.9),
 (170,(-1.86,7.72,1.91),(-3.79,7.55,2.12),20.2),
 (182,(-1.89,7.42,1.93),(-3.79,7.55,2.16),19.6),
 (190,(-1.84,7.22,1.88),(-3.79,7.55,2.14),19.9),
 (199,(-1.71,7.11,1.76),(-3.79,7.55,2.02),21.8),
 (211,(-.95,7.1,1.62),(-3.76,7.55,1.71),24.5),
 (220,(-.43,6.75,1.48),(-3.83,7.12,1.62),25.3),
 (232,(-1.01,5.06,1.6),(-3.87,5.28,2.01),22.2),
 (244,(-2.12,3.47,1.31),(-3.19,3.13,3),24.8),
 (250,(-2.22,3.11,1.33),(-3.19,3.1,3),25),
 (263,(-1.95,2.79,1.21),(-3.74,3.14,1.12),22.8),
 (269,(-1.9,2.72,1.16),(-3.74,3.14,1.1),23.1),
 (282,(-.72,3.9,1.4),(-3.58,9.68,1.52),23),
 (294,(-1.12,4.71,1.49),(-1.41,11.4,1.45),24.2),
 (301,(-.85,5.27,1.44),(-1.27,11.47,1.39),24.8),
]
def optical(row):
    f, eye, at, lens = row
    x,y,z = [a-b for a,b in zip(at,eye)]
    return (f,(*eye,math.pi/2+math.atan2(z,math.hypot(x,y)),math.atan2(-x,y),lens))
keys=list(map(optical,SHOTS))
def tangent(j,k):
    if j==0 or j==len(keys)-1: return 0
    def slope(i):
        return (keys[i+1][1][k]-keys[i][1][k])/(keys[i+1][0]-keys[i][0])
    a,b=slope(j-1),slope(j)
    return 0 if a*b<=0 else 2*a*b/(a+b)

scene=bpy.context.scene
assert scene.frame_end==301 and not scene.render.use_motion_blur
assert not [f for f in bpy.utils.blend_paths(absolute=True) if f and not Path(f).exists()]
scene.frame_set(1)
source=scene.camera
cam=source.copy()
cam.data=source.data.copy()
cam.name="04 • Portrait walkthrough"
cam.animation_data_clear()
cam.data.animation_data_clear()
source.users_collection[0].objects.link(cam)
scene.camera=cam
cam.data.sensor_fit="VERTICAL"
cam.data.sensor_height=36
cam.data.shift_y=cam.data.shift_x=0
for j,((a,p),(b,q)) in enumerate(zip(keys,keys[1:])):
    h=b-a
    for f in range(a,b+int(b==301)):
        u=(f-a)/h
        v=1-u
        val=[x*(1+2*u)*v*v+y*(1+2*v)*u*u+h*u*v*(v*tangent(j,k)-u*tangent(j+1,k)) for k,(x,y) in enumerate(zip(p,q))]
        cam.location=val[:3]
        cam.rotation_euler=(val[3],0,val[4])
        cam.data.lens=val[5]
        for ob,key in [(cam,'location'),(cam,'rotation_euler'),(cam.data,'lens')]:
            ob.keyframe_insert(key,frame=f)
scene.frame_set(1)
configure()
args=sys.argv[sys.argv.index('--')+1:]
profile=args[0]
width,samples={'proof':(270,5),'draft':(360,6),'master':(1080,128)}[profile]
height=width*16//9
folder=DIR/profile
folder.mkdir(exist_ok=True)
signature=hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
spec=folder/'source.json'
params=dict(camera=signature,width=width,height=height,samples=samples,count=301)
if spec.exists():
    if json.loads(spec.read_text())!=params:raise ValueError("Use a new folder for this revision")
else: spec.write_text(json.dumps(params,indent=2))
r=scene.render
r.resolution_x=width
r.resolution_y=height
r.resolution_percentage=100
r.pixel_aspect_x=r.pixel_aspect_y=1
r.use_persistent_data=True
r.image_settings.file_format='PNG'
r.image_settings.color_mode='RGB'
r.image_settings.color_depth='8'
r.image_settings.compression=20
c=scene.cycles
c.samples=samples
c.adaptive_min_samples=min(12,samples//2)
c.adaptive_threshold=.024
c.max_bounces=8
c.diffuse_bounces=3
c.glossy_bounces=4
c.sample_clamp_indirect=9
c.tile_size=2048
c.denoising_use_gpu=os.getenv('CPU_DENOISE')!='1'
if profile=='master':
    bpy.ops.wm.save_as_mainfile(filepath=str(DIR/'gautam_portrait.blend'),relative_remap=True,compress=True)
for f in map(int,args[1:]):
    assert 1<=f<=301
    if (DIR/'PAUSE').exists(): break
    out=folder/f'{f:03}.png'
    if out.exists():continue
    scene.frame_set(f)
    start=time.monotonic()
    tmp=folder/'writing.png'
    r.filepath=str(tmp)
    if 'FINISHED' not in bpy.ops.render.render(write_still=True):raise RuntimeError(f)
    tmp.replace(out)
    print('COMPLETE',profile,f,round(time.monotonic()-start,3),flush=True)
    if profile=='master':time.sleep(2)

