"""Add the reversible atelier fit-out to a copy of the front-approach scene.

Open blender/front/gautam_showroom_front.blend as the input. The earlier files
and their maps remain untouched. All dimensions are in metres.
"""
from pathlib import Path
from collections import defaultdict
import math
from math import sin, cos, pi
import hashlib
import json
import random
import bpy
import numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / 'front' / 'gautam_showroom_front.blend'
assert Path(bpy.data.filepath).resolve() == SOURCE.resolve(), 'Use the approved centered scene as input.'
D, S = bpy.data, bpy.context.scene
O, M = D.objects, D.materials
assert S.frame_start == 1 and S.frame_end == 301
assert S.camera.name.startswith('03')
S.frame_set(1)
rng = random.Random(3571)
initial = list(S.objects)


def group(name):
    c = D.collections.new(name)
    S.collection.children.link(c)
    return c


def named(name):
    return [o for o in initial if o.name.split('.')[0] == name and not o.hide_render]


def mount(obj, parent):
    if parent:
        obj.parent = parent
        obj.matrix_parent_inverse = parent.matrix_world.inverted()
    return obj


def assign(obj, mat):
    obj.material_slots[0].link = 'OBJECT'
    obj.material_slots[0].material = M[mat] if isinstance(mat, str) else mat


def shader(mat):
    return mat.node_tree.nodes.get('Principled BSDF')


def solid(name, rgb, rough=.43, metal=0., emission=0.):
    mat = M.new(name)
    mat.use_nodes = True
    bs = shader(mat).inputs
    bs['Base Color'].default_value = (*rgb, 1)
    bs['Metallic'].default_value = metal
    bs['Roughness'].default_value = rough
    if emission:
        bs['Emission Color'].default_value = (*rgb, 1)
        bs['Emission Strength'].default_value = emission
    return mat


def grain(mat, scale=68., height=.00034, strength=.16, gloss=(.27, .39)):
    tree = mat.node_tree
    bs = shader(mat).inputs
    xyz = tree.nodes.new('ShaderNodeTexCoord')
    xyz.location = (-880,-390)
    noise = tree.nodes.new('ShaderNodeTexNoise')
    noise.location = (-660,-385)
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 3.5
    tree.links.new(xyz.outputs['Object'], noise.inputs['Vector'])
    bump = tree.nodes.new('ShaderNodeBump')
    bump.location = (-258,-346)
    bump.inputs['Distance'].default_value = height
    bump.inputs['Strength'].default_value = strength
    tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    tree.links.new(bump.outputs['Normal'], bs['Normal'])
    remap = tree.nodes.new('ShaderNodeMapRange')
    remap.location = (-368,50)
    remap.inputs['To Min'].default_value, remap.inputs['To Max'].default_value = gloss
    tree.links.new(noise.outputs['Fac'], remap.inputs['Value'])
    tree.links.new(remap.outputs[0], bs['Roughness'])
    return mat


def shape(name, vertices, faces, mat, at=(0,0,0), radius=0, parent=None, uv=False):
    mesh = D.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh.materials.append(M[mat] if isinstance(mat,str) else mat)
    if uv:
        tex = mesh.uv_layers.new(name='Cut lengths')
        for loop in mesh.loops:
            p = mesh.vertices[loop.vertex_index].co
            tex.data[loop.index].uv = ((p.x+at[0] + p.y*.72)*.62, (p.z+at[2]+p.y*.37)*.57)
    o = O.new(name, mesh)
    current.objects.link(o)
    o.location = at
    if radius:
        b = o.modifiers.new('Finished radius', 'BEVEL')
        b.width = radius
        b.segments = 3
        b.harden_normals = True
        o.modifiers.new('Production normals','WEIGHTED_NORMAL')
    return mount(o,parent)


def box(name, at, size, mat, radius=.001, parent=None, uv=False):
    a,b,c = [v/2 for v in size]
    return shape(name, [(-a,-b,-c),(a,-b,-c),(a,b,-c),(-a,b,-c),
                        (-a,-b,c),(a,-b,c),(a,b,c),(-a,b,c)],
                 [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
                 mat, at, min(min(size)*.41,radius), parent, uv)


def cable(name, paths, mat, radius, res=2, parent=None):
    cu = D.curves.new(name, 'CURVE')
    cu.dimensions='3D'
    cu.bevel_depth=radius
    cu.bevel_resolution=res
    cu.use_fill_caps=True
    cu.materials.append(M[mat] if isinstance(mat,str) else mat)
    for path in paths:
        spline = cu.splines.new('POLY')
        spline.points.add(len(path)-1)
        for p,xyz in zip(spline.points,path):
            p.co=(*xyz,1)
    ob=O.new(name,cu)
    current.objects.link(ob)
    return mount(ob,parent)


def label(name, text, at, size, mat, angle=0, depth=.00065, parent=None):
    data=D.curves.new(name,'FONT')
    data.body=text
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.size=size
    data.space_character=1.08
    data.extrude=depth
    data.resolution_u=7
    data.materials.append(M[mat] if isinstance(mat,str) else mat)
    ob=O.new(name,data)
    current.objects.link(ob)
    ob.location=at
    ob.rotation_euler=(pi/2,0,angle)
    return mount(ob,parent)


def luminaire(name, eye, target, watts, size, tint, spot=None, glossy=False):
    data=D.lights.new(name,'SPOT' if spot else 'AREA')
    data.energy=watts
    data.color=tint
    if spot:
        data.spot_size=math.radians(spot)
        data.spot_blend=.79
        data.shadow_soft_size=size
    else:
        data.shape='RECTANGLE'
        data.size,data.size_y=size
    ob=O.new(name,data)
    current.objects.link(ob)
    ob.location=eye
    ob.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    ob.visible_glossy=glossy
    ob.visible_transmission=False
    return ob


def lathe(name,at,profile,mat,res=42):
    vertices = [(r*cos(2*pi*i/res),r*sin(2*pi*i/res),h) for r,h in profile for i in range(res)]
    faces=[]
    for row in range(len(profile)-1):
        for i in range(res):
            j,k = row*res+i,row*res+(i+1)%res
            faces.append((j,k,k+res,j+res))
    ob=shape(name,vertices,faces,mat,at)
    for p in ob.data.polygons:p.use_smooth=True
    return ob


ink = grain(solid('Atelier | powder coated steel',(.022,.029,.035),.34,.61),198,.00011,.11,(.28,.42))
brass = grain(solid('Atelier | brushed warm nickel',(.61,.432,.25),.26,.87),193,.000072,.12,(.18,.34))
brass.node_tree.nodes['Principled BSDF'].inputs['Anisotropic'].default_value=.38
back = solid('Atelier | black EPDM',(.012,.013,.015),.72)
white = solid('Atelier | cotton brochure paper',(.81,.85,.89),.69)
pale = solid('Atelier | soft white silkscreen',(.87,.88,.92),.28,.08,.24)
navy = solid('Atelier | indigo lacquer',(.011,.076,.142),.29,.15)
aqua = solid('Atelier | azure print',(.015,.346,.68),.37,.18)
milk = solid('Atelier | opal lens 3150K',(1,.655,.343),.35,0,4.8)
warm=(1,.585,.279)
cool=(.72,.84,1)


def contours(image):
    """March the actual alpha boundary, preserving the counters in the letters."""
    w,h = image.size
    pixels = np.empty(w*h*4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    a = np.pad(pixels.reshape(h,w,4)[:,:,3],1)
    mask = a>.5
    codes = (mask[:-1,:-1].astype(int) + 2*mask[:-1,1:] + 4*mask[1:,1:] + 8*mask[1:,:-1])
    graph = defaultdict(list)
    for j,i in zip(*np.where((codes != 0)&(codes != 15))):
        # Each crossed pixel edge has a unique identity, shared by two cells.
        e = [(i,j,0),(i+1,j,1),(i,j+1,0),(i,j,1)]
        edges = [edge for edge in e if mask[edge[1],edge[0]] != mask[edge[1]+edge[2],edge[0]+1-edge[2]]]
        if len(edges)==4 and codes[j,i]==5:
            edges=[e[0],e[3],e[1],e[2]]
        for k,l in zip(edges[::2],edges[1::2]):
            graph[k].append(l)
            graph[l].append(k)
    loops=[]
    while graph:
        first=next(iter(graph))
        point=first
        path=[]
        while point in graph:
            i,j,d=point
            v1,v2=a[j,i],a[j+d,i+1-d]
            u=(.5-v1)/(v2-v1)
            xy=(float(i+u*(1-d)-.5-w/2),float(j+u*d-.5-h/2))
            if not path or math.dist(path[-1],xy)>.06:path.append(xy)
            l,r=graph.pop(point)
            point=l if l in graph else r
        if len(path)>6:
            # Remove collinear interior samples from long straight strokes.
            simplified=[]
            for p in path:
                while len(simplified)>1:
                    a0,a1=simplified[-2:]
                    d=math.dist(p,a0)
                    if d<.5 or abs((p[0]-a0[0])*(a1[1]-a0[1])-(p[1]-a0[1])*(a1[0]-a0[0]))/d >.055:break
                    simplified.pop()
                simplified.append(p)
            if len(simplified)>3:loops.append(simplified)
    return loops


current=group('Atelier 01 | dimensional identity')
prints=named('Artwork / gautam')
image=next(n.image for n in prints[0].active_material.node_tree.nodes if n.type=='TEX_IMAGE')
paths=contours(image)
assert len(paths)>30, 'Expected transparent artwork'
print('Brand outlines',len(paths),sum(map(len,paths)),flush=True)
opal=solid('Atelier | halo channel',(.661,.785,.93),.31,.08,1.285)
channel=solid('Atelier | marine blue powder coat',(.018,.069,.127),.31,.66)
for name in ('Brass sign frame','Sign bezel','Opal face'):
    for o in named(name):
        o.hide_render=True
        o.hide_set(True)
for ob in prints:
    interior=ob.location.y>2
    # A slim dark outer spandrel keeps the HVAC sign legible in daylight.
    # At reception the sign floats directly in front of the walnut battens.
    if not interior:
        box('Shadowbox mounting cassette',(0,-.041,4.32),(3.74,.153,1.775),ink,.014)
        for side in (-1,1):
            box('Flush nickel reveal',(1.835*side,-.1195,4.32),(.008,.007,1.718),brass,.002)
        for z in [3.465,5.175]:
            box('Flush nickel reveal',(0,-.1195,z),(3.672,.007,.008),brass,.002)
    ob.scale*=1.119 if not interior else 1.00
    y = 13.705 if interior else -.208
    ob.location.y=y
    mat=ob.active_material
    if not interior:mat=mat.copy();assign(ob,mat)
    tree=mat.node_tree
    print_node=next(n for n in tree.nodes if n.type=='TEX_IMAGE')
    correction=tree.nodes.new('ShaderNodeGamma')
    correction.location=(-205,150)
    correction.inputs['Gamma'].default_value=.9
    tree.links.new(print_node.outputs['Color'],correction.inputs['Color'])
    bs=shader(mat).inputs
    tree.links.new(correction.outputs[0],bs['Emission Color'])
    bs['Emission Strength'].default_value=1.49 if interior else 1.84
    # The original unedited transparent PNG prints form the front faces.
    # Match the native UV dimensions without relying on a delayed depsgraph.
    width=abs(ob.data.vertices[1].co.x-ob.data.vertices[0].co.x)*abs(ob.scale.x)
    dot=width/image.size[0]
    for name,depth,thickness,bevel,material in [
        ('Opal perimeter',.0067,.008,.0013,opal),
        ('Channel wall',.030,.036,.001,channel),
        ('Halo return',.052,.006,.002,opal),
    ]:
        cu=D.curves.new(name,'CURVE')
        cu.dimensions='2D'
        cu.fill_mode='BOTH'
        cu.resolution_u=1
        cu.extrude=thickness*.5
        cu.bevel_depth=bevel
        cu.bevel_resolution=1
        cu.materials.append(material)
        for ring in paths:
            sp=cu.splines.new('POLY')
            sp.points.add(len(ring)-1)
            sp.use_cyclic_u=True
            for (x,z),p in zip(ring,sp.points):
                p.co=(x*dot,z*dot,0,1)
        solid_letter=O.new(name,cu)
        current.objects.link(solid_letter)
        solid_letter.rotation_euler.x=pi/2
        solid_letter.location=(0,y+depth,ob.location.z)
    for x in [-.86,0,.86]:
        box('Concealed sign stand-off',(x,y+.071,ob.location.z+.31),(.024,.052,.032),ink)


current=group('Atelier 02 | ashlar, spandrels and apron')
limestone=M['Travertine cladding'].copy()
limestone.name='Atelier | Jura limestone facade'
for n in limestone.node_tree.nodes:
    if n.type=='MIX_RGB':n.inputs[2].default_value=(.75,.69,.57,1)
    if n.type=='NORMAL_MAP':n.inputs['Strength'].default_value=.138
basalt=grain(solid('Atelier | sand blasted basalt',(.131,.124,.113)),107,.0007,.21,(.37,.54))
frit=solid('Atelier | ceramic safety frit',(.78,.78,.69),.33)
shader(frit).inputs['Alpha'].default_value=.61
for side in (-1,1):
    x=side*4.94
    box('Limestone return core',(x,.185,2.642),(.91,.297,5.36),back,.006)
    for i in range(7):
        box('Jura ashlar',(x,-.012,.326+i*.756),(.902,.108,.75),limestone,.003,uv=True)
    box('Water table',(x,-.029,.058),(.922,.128,.209),basalt,.006)
    box('Sand-cast wall light',(x,-.141,2.444),(.141,.161,.475),ink,.017)
    for sign in [-1,1]:
        box('Perforated luminaire trim',(x,-.141,2.444+sign*.194),(.143,.162,.012),brass,.004)
        box('Lensed aperture',(x,-.153,2.444+sign*.237),(.117,.102,.006),milk)
        luminaire('Stone wall cone',(x,-.181,2.444+sign*.253),(x,-.043,2.444+sign*1.135),
                  16.5,.046,warm,37)
    box('External corner flashing',(side*4.451,-.006,2.602),(.02,.22,5.286),brass,.005)
    box('Stone coping',(x,.028,5.264),(.952,.49,.091),ink,.008)
    # The recessed neighboring facades form a return, rather than blank planes.
    for k in range(4):
        x=side*(5.67+k*.798)
        box('Shopfront T-bar',(x,2.103,1.483),(.049,.184,3.04),ink,.004)
        box('High level T-bar',(x,2.103,4.738),(.043,.184,2.915),ink,.004)
    for k in range(7):
        x=side*(5.48+k*.068)
        box('Sun-break screen',(x,1.613,1.49),(.037,.19,3.006),brass,.002)
    for z in [.118,.205,2.856,4.897]:
        box('Shadow rail',(side*6.985,2.096,z),(3.988,.142,.034),ink)
    box('Transition pier',(side*5.336,1.22,1.48),(.094,1.91,3.123),ink,.003)
    for z in [.17,2.913]:
        box('Reveal strip',(side*5.384,1.217,z),(.017,1.776,.016),milk)
    box('Honed step edge',(side*3.29,-1.097,-.046),(2.63,.017,.011),brass,.002)
    for xx in [2.659,3.951]:
        box('Stone break',(side*xx,-.532,-.0395),(.003,1.10,.0018),back,0)
    # Small etched dots at two heights. Both parts of the moving doors stay
    # parented to the original sliding mechanisms for the whole tour.
    for center,y,width,parent in [(2.935,-.023,2.23,None),(.865,-.090,1.65,O['DoorRight' if side>0 else 'DoorLeft'])]:
        dashes=[]
        for j in range(int(width/.06)):
            x=side*(center-width/2+.03+j*.06)
            dashes.append([(x-.007,y,1.173),(x+.007,y,1.173)])
        cable('Ceramic safety dots',dashes,frit,.006,1,parent)
    for z in [3.151,3.19,.077,.111]:
        for x in (1.514,1.656):
            cable('Patch fitting / hex cap',[[(x*side,-.15,z),(x*side,-.146,z)]],brass,.006,1,O['DoorRight' if side>0 else 'DoorLeft'])
    for k in range(24):
        x=side*(1.98+k*.110)
        box('Extruded soffit channel',(x,-.106,5.173),(.067,1.151,.027),ink,.0018)
    for x in (2.19,3.97):
        box('Canopy downlight baffle',(x*side,-.394,5.163),(.207,.207,.032),ink,.004)
        box('Canopy downlight lens',(x*side,-.394,5.142),(.144,.144,.013),milk,.005)
    for x in (2.7,3.57):
        box('Spandrel fin',(x*side,.041,4.329),(.023,.052,1.744),brass,.003)
    # Lighting reflected in the entrance glazing originates on the far
    # side of the street, behind the optical center of the camera.
    for bay in range(4):
        x=side*(2.26+3.56*bay)
        box('Across the street | stone',(x,-22.4,2.44),(3.54,1.12,5.68),limestone,.012,uv=True)
        box('Across the street | reveal',(x,-21.76,2.037),(3.21,.141,3.66),ink,.008)
        box('Across the street | shop window',(x,-21.67,2.10),(3.11,.037,3.431),'Adjacent shop • glass')
        box('Across the street | linear light',(x,-21.57,3.71),(3.04,.021,.043),milk)
        for j in [-.75,0,.75]:
            box('Across the street | mullion',(x+j,-21.641,2.09),(.026,.038,3.43),ink)
        box('Across the street | cornice',(x,-21.35,4.071),(3.536,1.04,.172),basalt,.005)
        if bay%2==1:
            for z in [1.33,2.17,2.89]:
                box('Show window | translucent glass',(x,-21.59,z),(2.79,.012,.018),milk)
    # Break the duplicate-leaf symmetry with a small rotation and trim.
for o in named('potted_plant_02_leaves'):
    if -1.4 < o.location.y < 1.44 and abs(o.location.x)<4.15:
        o.rotation_euler.z+=rng.uniform(-.65,.65)
        o.scale.z*=rng.uniform(.95,1.11)
    if o.location.y < -4: o.rotation_euler.z+=rng.uniform(-.6,.6)
for o in named('Glazed ceramic'):
    if o.location.y<0:
        assign(o,basalt)
        for z in [.049,.074]:
            p=o.location
            ring=[(p.x+.232*cos(i*pi/50),p.y+.232*sin(i*pi/50),z) for i in range(101)]
            cable('Planter inlay',[ring],brass,.0035,2)
for o in named('Glass glint'):
    o.visible_glossy=False
    o.data.energy=19
for o in named('Evening wash'):
    o.data.energy=42
    o.data.color=(.97,.808,.57)
for o in named('Sky bounce'):o.data.energy=301
S.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.552

# Polished, cool-toned limestone in the forecourt. The geometry retains the
# joints and beveled edges. Read world coordinates for variation across tiles.
def stone_face(name,scale,shades,roughness):
    mat=grain(solid(name,(.5,.5,.5)),137,.00009,.07,roughness)
    tree=mat.node_tree
    def node(kind,x,y):
        ob=tree.nodes.new(kind);ob.location=(x,y);return ob
    link=tree.links.new
    coord=node('ShaderNodeNewGeometry',-1575,810).outputs['Position']
    stretch=node('ShaderNodeVectorMath',-1385,825)
    stretch.operation='MULTIPLY'
    stretch.inputs[1].default_value=scale
    link(coord,stretch.inputs[0])
    fine=node('ShaderNodeTexNoise',-1150,900)
    fine.inputs['Scale'].default_value=3.25
    fine.inputs['Detail'].default_value=8
    fine.inputs['Roughness'].default_value=.679
    link(stretch.outputs[0],fine.inputs['Vector'])
    # Slanted, anisotropic quartz seams. The broad wash and its fine
    # secondary threads are sampled in metres, without any polygon cells.
    warp=node('ShaderNodeVectorMath',-931,970)
    warp.operation='SCALE'
    warp.inputs['Scale'].default_value=.25
    link(fine.outputs['Color'],warp.inputs[0])
    p=node('ShaderNodeVectorMath',-743,958)
    p.operation='ADD'
    link(stretch.outputs[0],p.inputs[0]);link(warp.outputs[0],p.inputs[1])
    axis=node('ShaderNodeCombineXYZ',-348,841)
    for i,direction in enumerate([(.832,.79,1.091),(.185,-.209,-.079),(.045,.11,-.166)]):
        dot=node('ShaderNodeVectorMath',-540,1060-167*i)
        dot.operation='DOT_PRODUCT'
        dot.inputs[1].default_value=direction
        link(p.outputs[0],dot.inputs[0])
        link(dot.outputs['Value'],axis.inputs[i])
    v=node('ShaderNodeTexNoise',-132,1136)
    v.inputs['Scale'].default_value=1.57
    v.inputs['Roughness'].default_value=.513
    v.inputs['Detail'].default_value=6
    link(axis.outputs[0],v.inputs['Vector'])
    separation=node('ShaderNodeMath',52,1044)
    separation.operation='SUBTRACT'
    separation.inputs[1].default_value=.517
    link(v.outputs['Fac'],separation.inputs[0])
    dist=node('ShaderNodeMath',245,1007)
    dist.operation='ABSOLUTE'
    link(separation.outputs[0],dist.inputs[0])
    ramp=node('ShaderNodeValToRGB',459,1071)
    link(dist.outputs[0],ramp.inputs['Fac'])
    els=ramp.color_ramp.elements
    els[0].color=(*shades[0],1)
    els[1].position=.132
    els[1].color=(*shades[-1],1)
    for u,col in zip([.002,.006,.017,.047],shades[1:-1]):els.new(u).color=(*col,1)
    # Thin inclusions drift in and out along the vein as the crystal density changes.
    mix=node('ShaderNodeMixRGB',749,735)
    mix.blend_type='MIX'
    mix.inputs[1].default_value=(*shades[-1],1)
    link(fine.outputs['Fac'],mix.inputs[0])
    link(ramp.outputs[0],mix.inputs[2])
    shader(mat).location=(1006,533)
    tree.nodes.get('Material Output').location=(1362,541)
    link(mix.outputs[0],shader(mat).inputs['Base Color'])
    return mat

apron=stone_face('Atelier | silver travertine',(.46,.77,.71),
    [(.23,.212,.186),(.315,.288,.261),(.37,.36,.334),(.405,.4,.379),(.475,.461,.435),(.466,.446,.411)],(.188,.276))
for o in initial:
    if o.name.startswith('Promenade'):assign(o,apron)
    if o.name.startswith('Granite landing'):assign(o,basalt)
# Warm tone marble baluster with finer continuous bands across the returns.
stone=stone_face('Atelier | Calacatta Oro',(.863,.89,1.29),
    [(.278,.258,.231),(.425,.372,.303),(.544,.484,.429),(.731,.7,.65),(.69,.656,.622),(.804,.786,.747)],(.182,.238))
for name in ['Full slab / face','Return mitre','Quartz worktop','Calacatta tea table','Bench slab']:
    for ob in named(name):assign(ob,stone)


current=group('Atelier 03 | courtyard planting')
leaf=[solid('Atelier | foliage %d'%i,c,.41) for i,c in enumerate([(.037,.128,.012),(.082,.213,.026),(.154,.296,.043),(.041,.105,.016)])]
for mat in leaf:
    shader(mat).inputs['Subsurface Weight'].default_value=.035
    shader(mat).inputs['Coat Weight'].default_value=.17
trunk=grain(solid('Atelier | teak branch',(.123,.084,.047)),95,.002,.36,(.56,.81))
def tree(name, origin,scale,density,seed):
    """A real, branched tree with a folded midrib on each leaf, batched per crown."""
    randomiser=random.Random(seed)
    jitter=randomiser.uniform
    verts,faces,index=[],[],[]
    line=defaultdict(list)
    def world(xyz):return Vector(origin)+Vector(xyz)*scale
    for k in range(4):
        azi=2.4*k+seed
        stem=Vector((.052*cos(azi),.048*sin(azi),.0))
        route=[world(stem)]
        top=jitter(2.04,2.83)
        for j in range(1,10):
            t=j/9
            stem=Vector((jitter(.15,.34)*t*cos(azi),jitter(.13,.28)*t*sin(azi),t*top))
            route.append(world(stem))
            if j<3:continue
            for e in range(2):
                ang=j*2.41+azi+e*2.98
                ray=Vector((cos(ang),sin(ang),0))
                side=Vector((-sin(ang),cos(ang),0))
                end=stem+ray*jitter(.19,.50)*(1.55-t)+Vector((0,0,jitter(.09,.31)))
                half=stem.lerp(end,.54)+Vector((0,0,.098))
                line[.007].append([world(stem),world(half),world(end)])
                for m in range(3):
                    branch=end+side*(m-1)*jitter(.13,.19)+ray*.08
                    line[.0035].append([world(half),world(branch)])
                    for b in range(density):
                        a=ang+b*2.4
                        p=branch+Vector((jitter(-.118,.118),jitter(-.129,.129),jitter(-.094,.099)))
                        q=Vector((cos(a),sin(a),jitter(-.65,.79)))
                        r=Vector((-sin(a),cos(a),jitter(-.32,.32)))
                        d=jitter(.085,.198)
                        w=jitter(.022,.047)
                        # The branches behind the camera are far enough
                        # away that 4 divisions are sufficient for reflection.
                        rows=7 if scale<1.2 else 4
                        if .1<scale<1.2:
                            line[.00145].append([world(branch),world(p)])
                        hue=randomiser.choice([0,0,1,1,1,2,3])
                        arc=jitter(.018,.043)
                        angle=jitter(-.071,.039)
                        curl=jitter(-.6,.62)
                        base=len(verts)
                        for i in range(rows+1):
                            t=i/rows
                            mid=p+q*(d*t)+Vector((0,0,arc*sin(pi*t)+angle*t*t))
                            width=.0003+w*sin(pi*t)**.716*(1.22-.43*t)
                            wing=r*width+Vector((0,0,curl*width*t))
                            verts.extend([world(mid-wing), world(mid+Vector((0,0,width*.27))), world(mid+wing)])
                            if i>0:
                                k0=base+(i-1)*3
                                faces.extend([(k0,k0+3,k0+4,k0+1),(k0+1,k0+4,k0+5,k0+2)])
                                index.extend([hue,hue])
        line[.018].append(route)
    for r,paths in line.items():cable(name+' | limbs',paths,trunk,r*scale,1)
    o=shape(name+' | canopy',verts,faces,leaf[0])
    for mat in leaf[1:]:o.data.materials.append(mat)
    for i,p in zip(index,o.data.polygons):
        p.material_index=i
        p.use_smooth=True
    return o

for side in [-1,1]:
    tree('Plane tree',(side*6.28,-8.15,-.12),2.06,4,91+side)
    # The landscape strip is seen in the right and left return glazing.
    tree('Ficus',(side*5.77,.813,.419),1.036,4,35+side)
tree('Schefflera',(-2.63,12.48,.402),.715,5,831)
tree('Desk plant',(-1.303,12.65,1.185),.086,3,15)
for o in named('Rolled rim'):
    if o.location.y<0:assign(o,brass)


current=group('Atelier 04 | reception millwork')
# A tapered oak end anchored by a single diagonal inlaid brass strip.
walnut=M['Rift-cut walnut'].copy()
walnut.name='Atelier | hand-finished white oak'
for node in walnut.node_tree.nodes:
    if node.type=='MIX_RGB':node.inputs[2].default_value=(.98,.741,.48,1)
    if node.type=='NORMAL_MAP':node.inputs['Strength'].default_value=.228
reel=[]
for y in [12.241,12.252]:
    reel.extend([(x,y,z) for x,z in [(-1.59,.228),(-.46,.228),(-.93,.953),(-1.59,.953)]])
shape('Mitred oak apron',reel,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],ink,radius=.002)
for j in range(27):
    x=-1.565+j*.0415
    top=min(.947,.226+(-.46-x-.018)*.725/.47)
    if top<.25:continue
    box('Oak half round',(x,12.224,(.232+top)/2),(.035,.036,top-.232),walnut,.009,uv=True)
box('Counter edge band',(-1.57,12.208,.59),(.016,.012,.716),brass,.002)
cable('Diagonal ribbon',[[(-.46,12.207,.227),(-.93,12.207,.953)]],brass,.018,3)
cable('Recessed apron light',[[(-.437,12.218,.227),(-.905,12.218,.944),(1.565,12.218,.944)]],milk,.0065,2)
box('Apron ledge',(.326,12.208,.953),(2.54,.049,.014),brass,.003)
for i in [0,1]:
    x=-1.84+3.68*i
    luminaire('Reeded wall key',(x,13.466,3.219),(x,13.838,2.17),12,.068,warm,55)
for i in range(21):
    x=-3.766+i*.052
    box('Door veneer',(x,13.991,1.287),(.051,.0176,2.518),walnut,.0017,uv=True)
box('Pull mounting plate',(-3.686,13.978,1.113),(.062,.013,.438),ink,.0032)

for o in named('Consultation'):
    o.hide_render=True
    o.hide_set(True)
for o in named('Privacy band'):
    o.hide_render=True
    o.hide_set(True)
film=M['Acid etched privacy bands'].copy()
film.name='Atelier | bonded film'
bs=shader(film).inputs
bs['Base Color'].default_value=(.52,.591,.642,1)
bs['Transmission Weight'].default_value=.56
bs['Roughness'].default_value=.542
for x,w in [(2.677,.906),(3.655,.858)]:
    for z,h in [(.894,.042),(1.001,.026),(1.372,.57),(1.72,.021)]:
        box('Acid etched glazing band',(x,11.979,z),(w,.0028,h),film,0)
for text,z in [('Sales &',1.472),('Consultation',1.346)]:
    label('Studio wayfinding',text,(2.712,11.976,z),.096,ink)
box('Monitor foot rest',(.429,12.748,1.057),(.311,.151,.024),ink,.012)
box('Monitor satin trim',(.44,12.7995,1.117),(.504,.007,.006),brass)
for u in [-.14,.14]:
    for j in range(5):
        box('VESA vents',(.44+u,12.8005,1.165+j*.008),(.081,.004,.0035),back,.001)
cable('Desk cable',[[ (.615,12.793,1.151),(.637,12.748,1.124),(.669,12.749,1.077),(.714,12.782,1.045)]],back,.004,2)
# Neatly dressed desk with a sample binder and a slender visitor pen tray.
for i in range(3):
    mat=[white,navy,ink][i]
    obj=box('Sample binders',(-.21+i*.053,12.844,1.19),(.047,.188,.285),mat,.004)
    box('Spine label',(-.21+i*.053,12.749,1.232),(.031,.002,.078),brass,.001)
    box('Spine stop',(-.21+i*.053,12.749,1.119),(.032,.002,.004),brass,.001)
box('Pen tray',(.08,12.434,1.049),(.283,.084,.009),walnut,.003,uv=True)
for i in range(2):
    cable('Technical pen',[[(-.008,12.424+i*.015,1.058),(.136,12.42+i*.015,1.058)]],ink,.0046,3)
    cable('Nib',[[(-.011,12.424+i*.015,1.058),(-.002,12.424+i*.015,1.058)]],brass,.0029,2)

current=group('Atelier 05 | hospitality')
# Reuse the photographed weave at human scale. The existing two-tone
# rug was very high-contrast and dominated the frame on the return move.
rug=M['Slub wool rug']
for n in rug.node_tree.nodes:
    if n.type=='VALTORGB':
        els=n.color_ramp.elements
        for i,elem in enumerate(els):
            f=i/max(1,len(els)-1)
            elem.color=(.18+.235*f,.18+.218*f,.195+.18*f,1)
    if n.type=='TEX_NOISE':
        n.inputs['Scale'].default_value=12
        n.inputs['Detail'].default_value=5
for w,h in [(2.661,1.744),(2.621,1.704),(2.592,1.674)]:
    x,y=-1.74,9.745
    cable('Woven selvage',[[(x+a*w/2,y+b*h/2,.0157) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]]],'Upholstery piping',.0018,1)
wool=M['Woven upholstery']
for n in wool.node_tree.nodes:
    if n.type=='MIX_RGB':n.inputs[2].default_value=(.603,.596,.567,1)
    if n.type=='NORMAL_MAP':n.inputs['Strength'].default_value=.784
beverage=solid('Atelier | roasted coffee',(.032,.013,.004),.183)
ceramic=grain(solid('Atelier | bone china',(.886,.856,.81),.213),190,.000047,.072,(.154,.265))
for j,(x,y) in enumerate([(-1.925,9.465),(-1.558,9.477)]):
    z=.475
    lathe('Porcelain saucer',(x,y,z),[(0,0),(.053,0),(.074,.008),(.075,.012),(.07,.012),(.043,.005),(0,.005)],ceramic)
    lathe('Espresso cup',(x,y,z+.005),[(.019,0),(.026,.002),(.032,.012),(.039,.049),(.039,.059),(.037,.061),(.035,.059),(.032,.036),(.024,.008),(0,.008)],ceramic)
    lathe('Crema',(x,y,z+.005),[(.035,.051),(.032,.049),(0,.049)],beverage)
    handle=[(x+(-1 if j==0 else 1)*(.035+.018*sin(pi*t/18)),y,z+.038+.017*cos(pi*t/18)) for t in range(19)]
    cable('Cup handle',[handle],ceramic,.0038,3)
# Diffuse white downlight trims and discreet ceiling joints.
for o in named('Ceiling downlight trim'):
    x,y,z=o.location
    lathe('Shadow reveal ring',(x,y,3.319),[(.064,0),(.072,0),(.072,.012),(.065,.012),(.064,0)],ink,28)
for y in [3.26,6.72,10.18]:
    box('Ceiling slip joint',(0,y,3.332),(3.991,.004,.002),'Ivory plaster',0)
for n in ['Linear diffuser','Ceiling fill']:
    for o in named(n):
        o.data.energy*=.914
        o.data.color=tuple(v*.79+w*.21 for v,w in zip(o.data.color,(1,.91,.792)))


# The original underside skins had four-segment fillets with flat shading.
# Preserve the seat silhouette, but give the cotton wrap a continuous surface.
for name in ['Upholstered seat shell','Seat cushion','Sculpted wraparound chair']:
    for o in named(name):
        print('Upholstery',name,len(o.data.polygons),[m.type for m in o.modifiers],flush=True)
        for p in o.data.polygons:p.use_smooth=True
        has_bevel=False
        for modifier in list(o.modifiers):
            if modifier.type=='BEVEL':
                modifier.segments=12
                modifier.harden_normals=False
                has_bevel=True
            if modifier.type=='WEIGHTED_NORMAL':o.modifiers.remove(modifier)
        if not has_bevel and len(o.data.polygons)>20 and len(o.data.polygons)<5500:
            sub=o.modifiers.new('Tailored fabric surface','SUBSURF')
            sub.render_levels=2 if len(o.data.polygons)<252 else 1
            sub.levels=1

def upholstery(mat):
    tree=mat.node_tree
    link=tree.links.new
    bs=shader(mat).inputs
    # World-space triplanar mapping avoids missing/stretchy UVs on the backs.
    tex=tree.nodes.get('Image Texture')
    pos=tree.nodes.new('ShaderNodeNewGeometry')
    pos.location=(-1560,268)
    scale=tree.nodes.new('ShaderNodeVectorMath');scale.operation='SCALE'
    scale.inputs['Scale'].default_value=1.455
    scale.location=(-1350,277)
    link(pos.outputs['Position'],scale.inputs[0])
    for node in tree.nodes:
        if node.type=='TEX_IMAGE':
            node.projection='BOX'
            node.projection_blend=.156
            link(scale.outputs[0],node.inputs[0])
    noise=tree.nodes.new('ShaderNodeTexNoise');noise.location=(-991,-490)
    noise.inputs['Scale'].default_value=129
    noise.inputs['Detail'].default_value=3.0
    noise.inputs['Roughness'].default_value=.592
    link(pos.outputs['Position'],noise.inputs[0])
    blend=tree.nodes.new('ShaderNodeMixRGB');blend.location=(-212,106)
    blend.blend_type='MULTIPLY';blend.inputs[0].default_value=.61
    link(bs['Base Color'].links[0].from_socket,blend.inputs[1])
    link(noise.outputs['Fac'],blend.inputs[2])
    link(blend.outputs[0],bs['Base Color'])
    bump=tree.nodes.new('ShaderNodeBump');bump.location=(-212,-287)
    bump.inputs['Distance'].default_value=.0011
    bump.inputs['Strength'].default_value=.45
    link(noise.outputs['Fac'],bump.inputs['Height'])
    link(bump.outputs[0],bs['Normal'])
    bs['Sheen Weight'].default_value=.41
    bs['Sheen Roughness'].default_value=.72
upholstery(wool)


current=group('Atelier 06 | showroom display systems')
aluminum=grain(solid('Atelier | satin extrusion',(.562,.592,.607),.25,.827),223,.000064,.11,(.227,.352))
darktrim=grain(solid('Atelier | lacquered gunmetal',(.076,.086,.101),.277,.713),248,.000071,.105,(.213,.294))
silver=grain(solid('Atelier | porcelain silver',(.57,.598,.616),.255,.35),152,.000032,.09,(.18,.245))
for mat in [silver,M['Moulded off-white polymer'],M['Pearl • showroom panel']]:
    bs=shader(mat).inputs
    bs['Coat Weight'].default_value=.238
    bs['Coat Roughness'].default_value=.177
    bs['IOR'].default_value=1.537
shader(M['Pearl • showroom panel']).inputs['Base Color'].default_value=(.768,.812,.836,1)
shader(M['Pearl • showroom panel']).inputs['Roughness'].default_value=.184

def literature(y,heading):
    x,z=3.822,.381
    box('Acrylic foot',(x,y,z),(.167,.202,.012),aluminum,.005)
    box('Clear frame',(x,y,z+.13),(.012,.188,.248),'StorefrontGlass',.004)
    box('Brochure',(x-.008,y,z+.13),(.003,.174,.237),white,.0008)
    box('Indigo heading',(x-.01,y,z+.202),(.002,.174,.085),navy,.0005)
    label('Catalogue range',heading,(x-.0115,y,z+.201),.023,pale,-pi/2,.00018)
    box('Palette rule',(x-.0113,y+.02,z+.165),(.001,.067,.0035),aqua,0)
    for i,w in enumerate([.122,.128,.106,.117,.057]):
        box('Brochure type',(x-.0104,y+.067-w/2,z+.123-.014*i),(.0016,w,.0043),ink,0)
    box('Folio footer',(x-.0104,y,z+.019),(.0016,.166,.013),aqua,0)


def hand_control(x,y,z):
    box('Control cradle',(x+.014,y,z-.018),(.045,.101,.174),darktrim,.013)
    box('Display remote',(x-.012,y,z),(.032,.084,.198),ceramic,.011)
    box('Liquid crystal inset',(x-.028,y,z+.047),(.0029,.063,.055),ink,.0011)
    label('Remote readout','24°',(x-.0298,y,z+.048),.031,pale,-pi/2,.00021)
    for i in range(3):
        for j in [-1,1]:
            box('Silicone key',(x-.029,y+.016*j,z-.004-i*.027),(.007,.022,.013),aqua if (j==1 and i==0) else aluminum,.003)


for bay,(center,brand) in enumerate([(4.76,'Blue Star'),(6.98,'Mitsubishi'),(9.20,'Daikin')]):
    literature(center+.34,brand)
    hand_control(4.045,center-.84,1.507)
    box('Shadow gap under panel',(3.936,center,.116),(.42,2.071,.029),ink,.003)
    box('Recessed bench diffuser',(3.735,center,.119),(.032,2.027,.011),milk,.002)
    box('Upper cove',(3.982,center,3.163),(.207,2.036,.024),darktrim,.003)
    box('Frosted profile',(3.908,center,3.149),(.037,2.03,.009),milk)
    for z in [1.121,1.829]:
        box('Concealed track',(4.07,center,z),(.041,1.288,.025),ink,.002)
        box('Under case LED',(4.060,center,z-.013),(.014,1.268,.004),milk)
        luminaire('Diffused reveal',(3.992,center,z-.044),(4.12,center,z-.179),
                   2.65,(1.171,.052),warm)
    # A real material sample set, with a different binding on each shelf.
    for j in range(3):
        y=center-.435+.008*j
        box('Sample volume',(3.915,y,.385+j*.025),(.194,.273,.024),[navy,walnut,white][(j+bay)%3],.0019,uv=True)
        box('Paper edges',(3.815,y,.385+j*.025),(.006,.268,.017),white)
    if bay!=1:
        x,y,z=3.927,center-.778,.374
        lathe('Gallery ceramic',(x,y,z),[(.048,0),(.063,.009),(.077,.101),(.074,.113),(.066,.113),(.063,.098)],ceramic)
        lathe('Compost',(x,y,z),[(.065,.101),(0,.101)],back,24)
        tree('Gallery sprig',(x,y,z+.1),.105,2,593+bay)
    for z in [1.31,2.021]:
        # Stainless reveal and service mark variant on individual SKUs.
        box('Pressed housing reveal',(3.821,center,z-.096),(.015,1.104,.0047),aluminum,.00145)
        label('Inverter badge','Inverter',(3.813,center-.417,z-.049),.026,darktrim,-pi/2,.00054)
    box('Case divider',(3.951,center,2.483),(.026,1.626,.009),brass)
for ob in named('Compound front cover'):
    x,y,z=ob.matrix_world.translation
    if (6.8<y<7.12 and z>1.75) or (y<5.33 and z<1.8):assign(ob,silver)
# Soft controlled reflection visible in molded polymers, avoiding a flat white cap.
luminaire('North glazing reflection',(-1.08,7.52,2.414),(-3.779,7.55,2.084),
          4.14,(1.286,.077),(.806,.893,1),glossy=True)
for y in [5.32,7.55,9.76]:
    luminaire('Exhibit accent',(-2.97,y,3.118),(-4.074,y,1.664),
              16,.158,(1,.897,.764),42)
for y in [3.1,5.32,7.55,9.76]:
    box('Wall liner top',(-4.063,y,3.103),(.083,2.041,.016),darktrim)
    box('Wall liner glow',(-4.036,y,3.092),(.016,2.028,.007),milk)

current=group('Atelier 07 | split evaporator and fascia')
hinge=O['Service hinge']
bright=solid('Atelier | electroless nickel',(.593,.635,.692),.201,.854)
yellow=solid('Atelier | warning yellow',(.97,.591,.004),.41,0,.12)
blue=solid('Atelier | coated capillary tube',(.015,.142,.349),.283,.382)
graphite=solid('Atelier | service stencil',(.044,.057,.065),.513)
# Every moving detail here inherits the existing, fully animated hinge.
box('Anodized fascia insert',(-3.7398,7.55,2.020),(.0032,1.231,.0048),bright,.001,hinge)
label('Inverter emboss','Inverter',(-3.7387,7.081,2.064),.021,graphite,pi/2,.00037,hinge)
for y in (6.942,8.158):
    box('Panel split',(-3.741,y,2.125),(.0016,.00133,.189),aluminum,.00049,hinge)
for i in range(2):
    box('IR status aperture',(-3.738,8.05+i*.011,2.053),(.003,.004,.004),ink,.001,hinge)
for y in [6.991,7.452,8.092]:
    box('Molded clasp',(-3.8107,y,2.026),(.013,.019,.036),ceramic,.0028,hinge)
    box('Lock recess',(-3.8177,y,2.027),(.002,.009,.018),darktrim,.0007,hinge)
for y in [7.151,7.408,7.736,8.003]:
    box('Molded fascia rib',(-3.802,y,2.118),(.004,.003,.193),ceramic,.001,hinge)
for z in [2.056,2.149,2.183]:
    box('Cover support trim',(-3.8024,7.548,z),(.005,1.19,.003),ceramic,.001,hinge)
for i in range(6):
    box('Recessed rating print',(-3.803,7.28,2.09+.009*i),(.0007,.085 if i!=5 else .053,.002),graphite,0,hinge)

def caution(x,y,z,w):
    for dx,scale,mat in [(0,1,back),(.0002,.81,yellow)]:
        points=[(x+dx,y+u*w*scale,z+v*w*scale) for u,v in [(-.5,-.291),(.5,-.291),(0,.573)]]
        shape('Service caution',points,[(0,1,2)],mat)
    points=[(x+.00049,y+u*w,z+v*w) for u,v in [(.065,.342),(-.126,.017),(-.02,.021),(-.072,-.185),(.139,.093),(.028,.085)]]
    shape('Lightning symbol',points,[(0,1,2,3,4,5)],back)

caution(-3.7915,8.108,2.154,.043)
for j in range(3):
    box('Shield code',(-3.7913,8.104,2.134-.0035*j),(.0008,.033,.00138),graphite,0)
# Blue passivation with a cooler, raking reflection on the fin stock.
fin=shader(M['Hydrophilic fins']).inputs
fin['Base Color'].default_value=(.072,.259,.374,1)
fin['Roughness'].default_value=.216
fin['Anisotropic'].default_value=.373
for j in range(8):
    z=2.017+j*.025
    x=-3.813+.005*sin(j*.418)
    cable('Rolled evaporator seam',[[(x,6.975,z),(x+.005,7.43,z+.0012),(x,7.979,z)]],bright,.00089,2)
    for y in [6.978,7.975]:
        box('Header clip',(x+.003,y,z),(.007,.012,.005),aluminum,.001)
for side,y in [(-1,6.978),(1,7.976)]:
    loops=[]
    for j in range(3):
        z=2.025+j*.06
        loops.append([(-3.795-.002*sin(pi*k/16),y+side*(.009+.026*sin(pi*k/16)),z+.016*(1-cos(pi*k/16))) for k in range(17)])
        for h in [0,.032]:
            cable('Swaged collar',[[(-3.795,y+side*.007,z+h),(-3.795,y+side*.013,z+h)]],brass,.005,3)
    cable('Brazed return elbows',loops,'Annealed copper',.00371,2)
for i,mat in enumerate([blue,back,'Annealed copper']):
    cable('Wiring loom',[[(-3.795,8.143+i*.003,2.029),(-3.794,8.155+i*.003,2.039),(-3.799,8.155+i*.003,2.153),(-3.805,8.136,2.19+i*.005),(-3.816,8.117,2.201+i*.004)]],mat,.00157,2)
for y in [6.953,8.146]:
    cable('Hinge collar',[[(-3.771,y-.015,2.251),(-3.771,y+.015,2.251)]],aluminum,.0139,3)
    box('Hinge ear',(-3.778,y,2.225),(.013,.011,.033),ceramic,.002)
for z in [1.887,1.898]:
    box('Bottom lip detail',(-3.784,7.551,z),(.005,1.182,.002),aluminum,.00077)
luminaire('Fin stock kicker',(-3.274,7.561,1.724),(-3.827,7.536,2.119),
          .928,(.74,.034),(.563,.789,1),glossy=False)


current=group('Atelier 08 | cabinet construction')
# Fasteners, rating plates and folded flanges belong to the cabinet skin.
for name in ['Case screw','Duct flange fastener','Duct fastener','Retainer screw']:
    slots=[]
    for ob in named(name):
        p=ob.matrix_world.translation
        x=max((ob.matrix_world@Vector(v)).x for v in ob.bound_box)+.00014
        w=min(ob.dimensions.y,ob.dimensions.z)*.341
        a=rng.uniform(-.37,.45)
        for theta in [a,a+pi/2]:
            slots.append([(x,p.y+f*w*cos(theta),p.z+f*w*sin(theta)) for f in [-1,1]])
    cable('Cross recesses',slots,ink,.00081,1)
for z in [.67,1.55]:
    box('Service sticker',(-3.658,2.88,z-.208),(.0038,.188,.059),white,.001)
    box('Service band',(-3.655,2.879,z-.191),(.0018,.182,.016),navy,.0004)
    label('Outdoor category','AIR CONDITIONER',(-3.653,2.877,z-.191),.0125,pale,pi/2,.00015)
    for i in range(4):
        box('Rating plate rule',(-3.655,2.874,z-.206-.006*i),(.001,.093+.011*(i%2),.0022),graphite,0)
    caution(-3.652,2.81,z-.217,.032)
    box('Pressed foot seam',(-3.658,3.154,z-.253),(.0034,.812,.0036),aluminum,.001)
    cable('Fan guard ring',[[(-3.575,3.26+rr*cos(pi*i/54),z+rr*sin(pi*i/54)) for i in range(109)] for rr in [.041,.191,.201]],aluminum,.0023,2)
    for y in [2.811,3.448]:
        box('Vibration mount',(-3.781,y,z-.292),(.259,.093,.032),ink,.006)
        box('Mounting flange',(-3.768,y,z-.307),(.31,.123,.009),aluminum,.002)
    for i in range(7):
        box('Louver lip',(-3.628,2.9,z-.146+i*.041),(.004,.181,.0026),aluminum,.00071)
box('Model strip',(-3.541,5.081,1.893),(.004,.286,.022),graphite,.001)
label('Fan coil emboss','DUCTED FAN COIL',(-3.538,5.081,1.893),.0152,pale,pi/2,.0003)
caution(-3.540,5.52,1.891,.026)
for y in [4.811,5.829]:
    box('Service latch',(-3.543,y,2.35),(.019,.079,.036),aluminum,.004)
    box('Latch lever',(-3.527,y,2.347),(.018,.032,.022),ink,.003)
for i in range(4):
    angle=i*pi/2
    x,y=-3.19+.405*cos(angle),3.1+.405*sin(angle)
    for j in [-1,1]:
        point=(x+j*.202*sin(angle),y+j*.202*cos(angle),3.02)
        b=box('Cassette vane bearing',point,(.067,.011,.017),aluminum,.003)
        b.rotation_euler.z=angle
    x,y=-3.19+.317*cos(angle),3.1+.317*sin(angle)
    b=box('Filter frame seam',(x,y,3.02),(.004,.542,.005),darktrim,.001)
    b.rotation_euler.z=angle
for ob in named('Cassette cap'):
    x,y,z=ob.location
    cable('Quarter turn lock',[[(x-.006,y-.004,3.032),(x+.006,y+.004,3.032)]],ink,.0018)
for z in [1.269,2.021]:
    box('Tower reveal',(-3.506,9.76,z),(.009,.489,.005),aluminum,.001)
for i in range(4):
    z=1.24-i*.013
    box('Fan speed',(-3.488,9.805,z),(.0011,.011+i*.003,.0042),aqua,.00027)
for i in range(3):
    box('Memory key',(-3.5105,9.709+i*.051,1.085),(.011,.038,.016),darktrim,.005)
# Close the upper gap above the portal's forward edge.
for side in [-1,1]:
    box('Transom gasket',(side*3.027,.008,3.471),(2.363,.064,.047),ink,.003)


S.frame_set(1)
bpy.context.view_layer.update()
assert S.frame_end == 301 and not S.render.use_motion_blur
assert not [f for f in bpy.utils.blend_paths(absolute=True) if f and not Path(f).exists()]
S.render.filepath='//frames/'
target=HERE/'gautam_showroom_atelier.blend'
print('Atelier object count',len(S.objects),'New detail objects',len(S.objects)-len(initial),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,relative_remap=True)
print('Saved',target,hashlib.sha256(target.read_bytes()).hexdigest(),flush=True)
