"""Create the centered entry edition from the immutable production scene."""
from pathlib import Path
import hashlib,math,sys
import bpy
from mathutils import Vector

here=Path(__file__).resolve().parent
master=here.parent/'production'/'gautam_showroom.blend'
assert Path(bpy.data.filepath).resolve()==master.resolve()
assert hashlib.sha256(master.read_bytes()).hexdigest()=='fcfcfc7dfa0e2c3155d0a8c9f0edcf09a50922411ebf67bb6fc0a4d11873d772'
s=bpy.context.scene
src=s.camera
frames={}
for f in range(1,302):
    s.frame_set(f)
    frames[f]=(src.location.copy(),src.rotation_euler.copy(),src.data.lens,src.data.shift_y)
s.frame_set(1)
cam=src.copy()
cam.data=src.data.copy()
cam.name='03 • Front elevation and gallery'
cam.data.name='Full frontage / architectural shift'
cam.animation_data_clear()
cam.data.animation_data_clear()
src.users_collection[0].objects.link(cam)
s.camera=cam
def smooth(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)
for f,(pos,rot,lens,shift) in frames.items():
    # Keep a level optical axis and move the film gate to include the
    # canopy, door mat and forecourt. Ease into the existing indoor move.
    if f<38:
        u=smooth((f-1)/36)
        blend=smooth((f-22)/16)
        pos.x*=blend
        pos.y-=3.52*(1-u)
        pos.z=2.10*(1-u)+pos.z*u
        rot.z*=blend
        rot.x=math.pi/2+(rot.x-math.pi/2)*smooth((f-12)/26)
        lens+=3.61*(1-u)
        shift=.0287*(1-smooth((f-3)/31))
    cam.location=pos
    cam.rotation_euler=rot
    cam.data.lens=lens
    cam.data.shift_y=shift
    for obj,field in [(cam,'location'),(cam,'rotation_euler'),(cam.data,'lens'),(cam.data,'shift_y')]:
        obj.keyframe_insert(data_path=field,frame=f)
# An exterior layer of independently UV-mapped, physically bevelled honed marble.
# It sits above the original structural paving and below the existing mat.
root=here.parent/'refinement'/'assets'/'textures'
col=bpy.data.collections.new('08 • Honed marble promenade')
s.collection.children.link(col)
mat=bpy.data.materials.new('Forecourt • pearl grey marble')
mat.use_nodes=True
n=mat.node_tree.nodes
link=mat.node_tree.links.new
bs=n.get('Principled BSDF')
bs.inputs['IOR'].default_value=1.52
for kind,y in [('Diffuse',520),('Rough',165),('nor_gl',-180)]:
    tex=n.new('ShaderNodeTexImage');tex.location=(-710,y)
    tex.image=bpy.data.images.load(str(root/('marble_01_'+kind+'.jpg')),check_existing=True)
    if kind=='Diffuse':
        mul=n.new('ShaderNodeMixRGB');mul.location=(-330,y);mul.blend_type='MULTIPLY'
        mul.inputs[0].default_value=1
        mul.inputs[2].default_value=(.8,.754,.706,1)
        link(tex.outputs[0],mul.inputs[1]);link(mul.outputs[0],bs.inputs['Base Color'])
    elif kind=='Rough':
        tex.image.colorspace_settings.name='Non-Color'
        m=n.new('ShaderNodeMapRange');m.location=(-320,y)
        m.inputs['To Min'].default_value=.17;m.inputs['To Max'].default_value=.36
        link(tex.outputs[0],m.inputs[0]);link(m.outputs[0],bs.inputs['Roughness'])
    else:
        tex.image.colorspace_settings.name='Non-Color'
        m=n.new('ShaderNodeNormalMap');m.location=(-310,y);m.inputs['Strength'].default_value=.082
        link(tex.outputs[0],m.inputs['Color']);link(m.outputs[0],bs.inputs['Normal'])
obj=bpy.data.objects
print('PAVEMENT',[(o.name,o.location[:],o.dimensions[:],min((o.matrix_world@Vector(c)).z for c in o.bound_box)) for o in s.objects if o.name in ['Exterior paving','Ribbed entrance mat','Mat rib','Granite landing']],flush=True)
for o in s.objects:
    if o.name.startswith('Paving joint'):o.hide_render=True
template=obj['Honed marble slab']
for row in range(9):
    for j in range(-6,7):
        tile=template.copy()
        tile.data=template.data.copy()
        tile.name='Promenade %02d / %02d'%(row+1,j+7)
        col.objects.link(tile)
        tile.location=(j*1.42,-.484-row*.967,-.109)
        tile.dimensions=(1.414,.961,.026)
        tile.material_slots[0].link='OBJECT'
        tile.material_slots[0].material=mat
        uv=tile.data.uv_layers.active or tile.data.uv_layers.new()
        for loop in tile.data.loops:
            p=tile.data.vertices[loop.vertex_index].co
            u=p.x*tile.scale.x;v=p.y*tile.scale.y
            uv.data[loop.index].uv=(.82+j*.559+u*.44,.12+row*.367+v*.44)
        if not tile.modifiers:
            b=tile.modifiers.new('Honed edge','BEVEL');b.width=.0017;b.segments=2
s.frame_set(1)
bpy.context.view_layer.update()
assert abs(cam.location.x)<1e-6 and abs(cam.rotation_euler.z)<1e-6
for f in [1,14,22,32,36,37,38,39,71,182,301]:
    s.frame_set(f)
    print('CAMERA',f,list(cam.location),list(cam.rotation_euler),cam.data.lens,cam.data.shift_y,flush=True)
    if f>=38:
        assert (src.location-cam.location).length <.00001 and (src.rotation_euler.to_matrix()@Vector((0,0,-1))-cam.rotation_euler.to_matrix()@Vector((0,0,-1))).length<.00001
s.frame_set(1)
s.render.filepath='//frames/'
bpy.ops.wm.save_as_mainfile(filepath=str(here/'gautam_showroom_front.blend'),compress=True,relative_remap=True)
