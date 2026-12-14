"""Run on a copy of the approved shot in Blender 5.3. Keep every camera key."""
import bpy, math, random, hashlib
from pathlib import Path
from mathutils import Vector
from math import radians
root=Path(__file__).resolve().parent
src=Path(bpy.data.filepath)
assert hashlib.sha256(src.read_bytes()).hexdigest().startswith('fd48e482975e')
scene=bpy.context.scene
assert scene.frame_end==301 and scene.camera.name=='02 Scroll tour'
def material(name): return bpy.data.materials[name]
def nodes(name): return material(name).node_tree.nodes
def shader(name): return nodes(name).get('Principled BSDF').inputs
def base(ob): return ob.name.split('.')[0]
def members(name): return list(bpy.data.collections[name].objects)
def resize(children, center, scale, name):
    mount=bpy.data.objects.new(name,None)
    scene.collection.objects.link(mount)
    mount.location=center
    for ob in children:
        if not ob.parent:
            ob.parent=mount
            ob.location-=Vector(center)
    mount.scale=scale
    mount.empty_display_size=.1
# Wall cabinets were almost 5 times as wide as tall. Compress the rails, shell,
# filter arrays, spindle and outlets together so animated covers stay registered.
for i,y in enumerate([2.54,4.76,6.98,9.2,11.42]):
    for j,z in enumerate([1.28,1.99,2.68]):
        row=[o for o in members('EastBay'+str(i))+members('Mechanical detail')
             if o.location.x>3.68 and abs(o.location.y-y)<.97 and abs(o.location.z-z)<.191]
        resize(row,(4.10,y,z),(1,.70+.025*((i+j)%3),1),'Wall mount')
# Keep the oversize classroom cutaway large enough to read on the original route.
hero=[o for o in members('Mechanical detail')+members('Split • indoor unit')+
       members('Cooling • streamlines') if -4.18<o.location.x<-3.35 and
       abs(o.location.y-7.55)<.85 and o.location.z>1.79]
for name in ['Service hinge','Discharge pivot','Air curtain']:
    if bpy.data.objects[name] not in hero:hero.append(bpy.data.objects[name])
# These splines store world coordinates in their control points. Their object
# origins are at the room origin, outside the bounds of the other parts.
hero.extend(o for o in members('Mechanical detail') if o.type=='CURVE' and base(o) in {
    'Brazed hairpin','Coil end plate','Distributor elbow','Distributor riser','Jacketed harness'
} and o not in hero)
resize(hero,(-4.10,7.55,2.06),(1,.897,1),'Exhibition split mount')
# Die-cut filter pull tabs and captive cross-head recesses on the shield.
def bar(name,pos,size,finish,r=.001,parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    o=bpy.context.object
    o.name=name
    o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material(finish))
    if r:
        bevel=o.modifiers.new('Mould radius','BEVEL')
        bevel.width=r
        bevel.segments=4
        bevel.harden_normals=True
        o.modifiers.new('Face normals','WEIGHTED_NORMAL')
    if parent:
        o.parent=parent
        o.location-=parent.location
    return o
mount=bpy.data.objects['Exhibition split mount']
for y in (7.745,7.185):
    for j in range(3):
        bar('Filter grip',(-3.7864,y,2.009+j*.003),(.0014,.03,.0012),'Moulded off-white polymer',.0004,mount)
for z in (2.053,2.178):
    for dims in [(.0005,.006,.001),(.0005,.001,.006)]:
        bar('Screw recess',(-3.7889,8.171,z),dims,'Moulded rubber fittings',0,mount)
for y in (6.962,8.138):
    bar('Outlet guide bearing',(-3.79,y,1.937),(.016,.01,.038),'Moulded off-white polymer',.004,mount)
for z in (1.174,1.188,1.202):
    bar('Tower status tick',(-3.490,9.806,z),(.003,.013,.003),'Temperature display segments',.001)
# A recessed return screen behind the cassette bars, and pressed corner joints.
for i in range(27):
    bar('Return mesh support',(-3.19,2.834+.0205*i,3.013),(.55,.002,.002),'Brushed aluminium',.00045)
for side in (-1,1):
    for end in (-1,1):
        bar('Cassette joint',(-3.19+side*.417,3.1+end*.419,3.040),(.181,.0018,.0016),'Moulded rubber fittings',0).rotation_euler.z=side*end*math.pi/4
# Pull out satin highlights on ABS without turning it into polished enamel.
abs_mat=shader('Moulded off-white polymer')
abs_mat['Roughness'].default_value=.272
abs_mat['Coat Weight'].default_value=.115
abs_mat['Coat Roughness'].default_value=.24
abs_mat['Base Color'].default_value=(.775,.79,.798,1)
shader('StorefrontGlass')['Roughness'].default_value=.012
shader('Brushed aluminium')['Anisotropic'].default_value=.35
shader('Woven upholstery')['Sheen Weight'].default_value=.48
for title,rough,relief in [('MarbleFloor',.24,.064),('Graphite display panels',.62,.082),
                             ('Satin fascia',.49,.054),('Rift-cut walnut',.74,.4)]:
    for node in nodes(title):
        if node.type=='MATH':node.inputs[1].default_value=rough
        if node.type=='NORMAL_MAP':node.inputs['Strength'].default_value=relief
# Slight cut-to-cut grain variation without mapping discontinuities in time.
rng=random.Random(28)
for o in scene.objects:
    if base(o)=='Walnut reception fluting':
        o.location.y+=rng.uniform(-.001,.001)
        o.scale.x*=rng.uniform(.975,1.025)
    if o.type=='FONT':
        o.data.resolution_u=18
        if o.data.body in ('Sales','Service','Support'):o.data.size*=1.06
        elif o.data.body=='24' and o.parent:o.data.size*=1.28
    if o.type=='LIGHT':
        n=base(o)
        o.data.energy*=dict([('Sky bounce',1.24),('Track wash',.8),('Ceiling fill',.8),
          ('Product softbox',.83),('Shelf accent',1.45),('Walnut wash',1.28),
          ('Counter wash',1.55),('Linear diffuser',1.08),('Canopy pool',1.28)]).get(n,1)
        if n=='Display focus':
            o.data.spot_blend=.86
            o.data.color=(1,.836,.652)
def area(name,eye,point,power,w,h,color):
    l=bpy.data.lights.new(name,'AREA')
    l.shape='RECTANGLE'
    l.size=w
    l.size_y=h
    l.energy=power
    l.color=color
    obj=bpy.data.objects.new(name,l)
    bpy.data.collections['Lighting'].objects.link(obj)
    # Bounce sources are outside the architectural fixture schedule. Prevent
    # the emitter rectangles appearing in glazing and mirror paths.
    obj.visible_glossy=False
    obj.visible_transmission=False
    obj.location=eye
    obj.rotation_euler=(Vector(point)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
area('Window bounce',(2.8,-.65,2.74),(-3.94,6.5,1.8),126,3.8,1.8,(.76,.89,1))
area('Service highlight',(-3.18,6.68,3.05),(-3.83,7.6,2.1),16,.14,1.02,(1,.938,.87))
area('Diffuser edge',(-2.4,8.93,2.36),(-3.81,7.55,2.14),8,.19,.78,(.74,.89,1))
area('Tower return',(-3.02,10.6,2.84),(-3.7,9.76,1.66),12,.14,.72,(1,.87,.76))
scene.view_settings.exposure=-.17
scene.render.filter_size=1.09
scene.frame_set(1)
bpy.context.view_layer.update()
print('Mounted hero',len(hero),'components',flush=True)
assert not [f for f in bpy.utils.blend_paths(absolute=True) if f and not Path(f).exists()]
bpy.ops.wm.save_as_mainfile(filepath=str(root/'gautam_showroom_review.blend'),compress=True)
