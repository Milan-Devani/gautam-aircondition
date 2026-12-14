"""Fit out the approved concept in a copy of the existing showroom. Blender 5.3."""
import bpy, math, sys, os, random
from mathutils import Vector
from pathlib import Path
root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent/'refinement'))
from configure_cycles import configure
s=bpy.context.scene
assert s.frame_end == 301 and Path(bpy.data.filepath).name=='gautam_showroom_review.blend'
s.frame_set(1)
D=bpy.data
O=D.objects
M=D.materials
pi=math.pi
def base(o): return o.name.split('.')[0]
def group(key): return list(D.collections[key].objects)
def hide(o): o.hide_render=True; o.hide_set(True)
def collection(name):
    c=D.collections.new(name); s.collection.children.link(c); return c
def finish(name,color,rough=.35,metal=0,light=0):
    mat=M.new(name);mat.use_nodes=True
    sh=mat.node_tree.nodes.get('Principled BSDF').inputs
    sh['Base Color'].default_value=(*color,1)
    sh['Metallic'].default_value=metal
    sh['Roughness'].default_value=rough
    if light:
        sh['Emission Color'].default_value=(*color,1)
        sh['Emission Strength'].default_value=light
    return mat
def replace(o,mat):
    o.material_slots[0].link='OBJECT'
    o.material_slots[0].material=M[mat] if isinstance(mat,str) else mat
def mesh(name,verts,faces,mat):
    m=D.meshes.new(name); m.from_pydata(verts,[],faces);m.update()
    m.materials.append(M[mat] if isinstance(mat,str) else mat)
    o=O.new(name,m);col.objects.link(o)
    return o
def block(name,at,dims,mat,r=.002):
    x,y,z=[n/2 for n in dims]
    o=mesh(name,[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],
         [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
    o.location=at
    if r:
        mod=o.modifiers.new('Eased edges','BEVEL');mod.width=min(r,min(dims)*.44)
        mod.segments=4;mod.harden_normals=True
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def area(name,eye,at,watts,w,h,color,visible=False):
    l=D.lights.new(name,'AREA');l.shape='RECTANGLE';l.energy=watts
    l.size=w;l.size_y=h;l.color=color
    o=O.new(name,l);col.objects.link(o)
    o.location=eye;o.rotation_euler=(Vector(at)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    o.visible_glossy=visible;o.visible_transmission=False
    return o
def duplicate(ob,delta):
    o=ob.copy();col.objects.link(o);o.location+=Vector(delta);return o
def artwork(label,at,width,angle=0,parent=None,glow=.2):
    # UV-printed signs use exactly the transparent, unmodified company artwork.
    img=D.images.load(str(root/'marks'/(label+'.png')),check_existing=True)
    name='Print / '+label+' / '+str(glow)
    mat=M.get(name)
    if not mat:
        mat=finish(name,(1,1,1),.28,light=glow)
        nt=mat.node_tree;ps=nt.nodes.get('Principled BSDF')
        tex=nt.nodes.new('ShaderNodeTexImage');tex.image=img;tex.location=(-470,240)
        tex.interpolation='Linear';tex.extension='CLIP'
        for key in ('Base Color','Emission Color'):nt.links.new(tex.outputs[0],ps.inputs[key])
        nt.links.new(tex.outputs['Alpha'],ps.inputs['Alpha'])
        ps.inputs['Specular IOR Level'].default_value=.09
    x=width/2;z=x*img.size[1]/img.size[0]
    o=mesh('Artwork / '+label,[(-x,0,-z),(x,0,-z),(x,0,z),(-x,0,z)],[(0,1,2,3)],mat)
    uv=o.data.uv_layers.new(name='Print')
    for idx,co in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[idx].uv=co
    o.location=at;o.rotation_euler.z=angle
    o.visible_shadow=False
    if parent:
        o.parent=parent;o.matrix_parent_inverse=parent.matrix_world.inverted()
    return o
ink='Charcoal aluminium';glass='StorefrontGlass';led='Warm light diffusers'
bronze=finish('Champagne / satin PVD',(.59,.36,.16),.27,.83)
bronzed=finish('Umber aluminium',(.16,.091,.045),.3,.8)
porcelain=finish('Opal / front lit',(.98,.84,.66),.32,light=1.44)
opal=finish('Pearl polymer / lit',(.86,.89,.93),.24,light=1.24)
spandrel=finish('Spandrel / midnight blue',(.036,.062,.098),.12,.54)
soft=(1,.58,.25)
day=(.67,.81,1)
col=collection('01 • Street and curtain wall')
for o in group('GAUTAM | original artwork'):hide(o)
for o in group('Facade'):
    if base(o) not in {'Grout bed','Honed marble slab','Storefront granite riser','Glazing mullion','Sliding door track','Jamb seal','Fixed glass sidelight','Fixed glazing cill','Pivot patch','Continuous channel','Entry stop','Overhead sensor'}:hide(o)
for o in group('Lighting'):
    if base(o) in {'Halo return','Canopy pool','Shelf accent'}:hide(o)
    if base(o)=='Sky bounce':o.data.energy*=.56
    if base(o)=='Track wash':o.data.energy*=.69
    if base(o)=='Linear diffuser':o.data.energy*=.68
    if base(o)=='Display focus':o.data.energy*=.72
    if base(o)=='Waiting area pool':o.location.x-=3.92
s.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.82
block('Floating canopy',(0,1.47,5.334),(9.43,4.44,.224),ink,.014)
block('Soﬃt inlay',(0,1.49,5.208),(9.19,4.21,.032),bronzed)
block('Transom shadow',(0,.032,3.362),(8.95,.45,.179),ink,.01)
block('Threshold pin light',(0,-.202,3.398),(8.85,.016,.011),led)
block('Spandrel backing',(0,.228,4.321),(8.96,.172,1.804),spandrel)
for i in range(5):
    x=(i-2)*1.786
    block('High glazing',(x,.084,4.33),(1.77,.024,1.765),glass)
    block('High glazing cap',(x+.891,.066,4.33),(.022,.071,1.784),ink)
for side in [-1,1]:
    x=side*4.30
    block('Corner column',(x,.056,2.6),(.33,.38,5.21),ink,.009)
    block('Corner glass stop',(side*4.111,-.062,1.63),(.014,.041,3.25),bronzed)
    block('Entry reveal',(side*1.803,-.066,1.63),(.061,.192,3.26),ink,.005)
    block('Portal trim',(side*1.8,-.166,1.63),(.014,.009,3.26),bronze)
    wall=O['West wall' if side<0 else 'East wall']
    wall.location.y=8.13 if side==-1 else 8.89
    wall.dimensions.y=2*(14.22-wall.location.y)
    end=2.07 if side==-1 else 3.6
    for i in range(2):
        block('Corner return',(x,(i+.5)*end/2,1.654),(.015,end/2-.022,3.3),glass)
        block('Side fins',(x,(i+1)*end/2,2.6),(.102,.064,5.2),ink)
    block('Return spandrel',(x,1.81,4.27),(.115,3.62,1.893),spandrel)
    block('Return roof',(side*4.39,8.94,3.53),(.12,10.8,.44),ink)
    for i in range(6):
        block('Limestone path',(side*(5.01+i*1.2),6,-.148),(1.19,12,.083),'Travertine cladding')
    for j in range(9):
        block('Side colonnade',(side*6.22,.4+j*1.52,1.53),(.22,.124,3.22),bronzed,.015)
    block('Canopy beam',(side*6.22,6.32,3.22),(.25,13,.212),bronzed)
    area('Entry downlight',(side*2.91,-.44,5.12),(side*2.91,-.74,0),58,.39,.39,soft)
    area('Planter uplight',(side*2.76,-1.05,.045),(side*2.87,-.58,1.39),17,.16,.12,soft)
    area('Vestibule wash',(side*1.1,.22,3.23),(side*1.24,-.56,.12),29,1.35,.22,soft)
# Dark structural rails and a backlit opal panel.
for y,z,w,h in [(-.047,4.32,3.68,1.82),(13.735,2.28,2.66,1.445)]:
    block('Brass sign frame',(0,y,z),(w,.161,h),bronzed,.026)
    block('Sign bezel',(0,y-.084,z),(w-.052,.021,h-.044),bronze,.012)
    block('Opal face',(0,y-.103,z),(w-.091,.023,h-.086),porcelain,.009)
    artwork('gautam',(0,y-.116,z),min((h-.155)*763/405,w-.28),glow=.70)
# Relocate two planters and add varied grouped plantings outside the return glass.
plants=group('Botanical specimens')
for o in plants:
    if o.location.y<1:
        side=1 if o.location.x>0 else -1
        origin=Vector((3.57*side,.82,0))
        offset=o.location-origin
        o.location=Vector((2.97*side,-.65,-.092))+offset*1.14
        o.scale*=1.14
        for j,(x,y,scale) in enumerate([(3.71,.68,.72),(5.40,1.71,1.35),(5.11,3.38,1.19),(5.64,4.9,1.96),(5.35,5.86,1.22),(5.28,9.0,1.55),(5.74,11,2.01)]):
            c=duplicate(o,(0,0,0));c.location=Vector((side*x,y,0 if j==0 else -.098))+offset*scale
            c.scale*=scale/1.14;c.rotation_euler.z+=.76*j+side
for x in [-3.97,-2.19,2.19,3.97]:
    block('Recess light',(x,-.394,5.183),(.18,.18,.02),led)
area('Side daylight',(-5.84,1.32,2.37),(1.1,5,.5),161,2.11,2.4,day)
area('East daylight',(5.91,1.61,2.42),(-2.61,6,.47),218,2.91,2.4,day)
col=collection('02 • Consultation and reception')
for o in group('Lounge')+plants+group('Consultation')+group('Reception'):
    if o in group('Lounge') or (1.9<o.location.x<2.6 and 9.5<o.location.y<10 and o.location.z<1):
        o.location.x-=3.89;o.location.y-=.08
    if base(o) in {'Counter reed','Mitred marble apron','Apron diffuser','Brass corner return','Desk base light'}:hide(o)
# Continuous vein across the reception desk and its two returns
def stone(name,at,dims):
    obj=block(name,at,dims,'Veined counter slab',.009)
    uv=obj.data.uv_layers.new(name='Bookmatch')
    for poly in obj.data.polygons:
        for idx in poly.loop_indices:
            v=obj.data.vertices[obj.data.loops[idx].vertex_index].co
            uv.data[idx].uv=(.5+(v.x+v.y*.48)*.31,.49+(v.z-v.y*.71)*.52)
stone('Full slab / face',(0,12.287,.60),(3.2,.072,.744))
for side in [-1,1]:stone('Return mitre',(1.567*side,12.747,.60),(.07,.862,.744))
block('Recessed satin plinth',(0,12.389,.136),(3.11,.218,.192),bronze,.006)
block('Floating toe light',(0,12.258,.214),(3.104,.021,.018),led)
block('Inlaid counter trim',(0,12.25,.965),(3.186,.006,.009),bronze)
block('Desk skirting',(0,12.425,.054),(3.084,.257,.071),bronzed)
for side in [-1,1]:
    area('Stone wash',(side*.82,11.46,2.9),(side*.78,12.37,.44),17,1.28,.36,(1,.86,.7))
    area('Wall return',(side*.97,13.59,2.33),(side*1.17,13.89,2.33),4,.42,1.29,soft)
for x in [2.13,3.18,4.14]:
    block('Consultation fin',(x,11.994,1.64),(.043,.048,3.28),ink)
block('Partition head',(3.13,11.994,3.24),(2.036,.061,.064),ink)
block('Meeting glass',(3.67,11.99,1.621),(.904,.011,3.187),glass)
block('Consultation return',(2.13,13.015,1.621),(.012,2.019,3.187),glass)
block('Meeting door',(2.656,11.99,1.604),(.982,.014,3.167),glass)
block('Door grip',(2.282,11.921,1.087),(.025,.032,.63),bronze,.01)
for z in [.812,1.352]:block('Anchor',(2.282,11.962,z),(.024,.07,.023),bronze)
col=collection('03 • Brand gallery')
for o in group('Consultation')+group('Mechanical detail')+plants:
    if o.location.x>3.58 and o.location.z<1.2 and not o.parent:hide(o)
for o in group('RoomShell'):
    if base(o) in ['Black lighting track','Track spotlight barrel','Spotlight lens'] and o.location.x<0:o.location.x+=.59
for o in group('Lighting'):
    if base(o) in ['Display focus','Track wash'] and o.location.x<0:o.location.x+=.59
for o in group('Outdoor unit display'):
    if base(o) in ('Condenser display backing','Condenser platform'):hide(o)
for o in list(s.collection.objects):
    if base(o)=='Wall mount' and (o.location.z>2.4 or o.location.y<3 or o.location.y>10):
        for child in o.children:hide(child)
for i in range(5):
    for o in group('EastBay'+str(i)):
        if not o.parent:hide(o)
for idx,(y,brand) in enumerate([(4.76,'bluestar'),(6.98,'mitsubishi'),(9.2,'daikin')]):
    block('Bay rear edge',(4.168,y,1.62),(.098,2.201,3.12),bronzed)
    panel=block('Linen panel',(4.112,y,1.62),(.044,2.116,3.04),'Graphite display panels')
    uv=panel.data.uv_layers.new()
    for idx2,loop in enumerate(panel.data.loops):
        p=panel.data.vertices[loop.vertex_index].co;uv.data[idx2].uv=(p.y*.42+.44,p.z*.36+.49)
    for side in [-1,1]:
        block('Display fin',(4.048,y+side*1.085,1.63),(.215,.028,3.126),bronze)
        block('Backlighting',(4.064,y+side*1.042,1.63),(.016,.011,3.076),led)
    block('Lightbox chassis',(4.039,y,2.73),(.082,1.782,.524),bronzed,.014)
    block('Opal display face',(3.981,y,2.73),(.05,1.731,.485),opal,.008)
    artwork(brand,(3.954,y,2.733),1.193 if idx==1 else 1.28,-pi/2,glow=.65)
    for z in [1.312,2.016]:
        artwork(brand,(3.826,y+.391,z+.045),.153,-pi/2)
    block('Floor strip',(4.024,y,.112),(.029,2.107,.016),led)
    block('Floating bench',(3.95,y,.225),(.504,2.178,.191),'Rift-cut walnut',.008)
    stone('Bench slab',(3.94,y,.345),(.528,2.188,.058))
    for z in (.16,2.394):
        area('Gallery wall graze',(3.873,y,z),(4.19,y,z+(.41 if z<1 else -.32)),7,1.92,.036,soft)
for o in group('WestBay2'):
    if base(o)=='Fitted charcoal panel':
        mat=M['Graphite display panels'].copy();mat.name='Clay brushed panels'
        for n in mat.node_tree.nodes:
            if n.type=='MIX_RGB':n.inputs[2].default_value=(.46,.31,.212,1)
        replace(o,mat)
for z in [1.71,2.48]:
    block('Exhibition trim',(-4.065,7.55,z),(.037,1.78,.012),bronze)
    block('Recessed LED',(-4.045,7.55,z),(.01,1.741,.006),led)
    area('Split edge',(-3.978,7.55,z),(-4.09,7.55,z+.14),2,.053,1.47,soft)
col=collection('04 • Demonstration hardware')
for n in ('24.001','Flush display window','Inlaid metallic reveal'):hide(O[n])
hinge=O['Service hinge']
artwork('daikin',(-3.7402,7.078,2.176),.145,pi/2,hinge,.09)
artwork('temp',(-3.7403,8.047,2.128),.096,pi/2,hinge,4)
for z in [.84,1.72]: artwork('daikin',(-3.624,2.894,z),.14,pi/2)
artwork('daikin',(-3.485,9.755,1.31),.094,pi/2)
for ob in group('Mechanical detail'):
    if base(ob)=='Polyester mesh':
        # Service sample has the dust screens removed to expose the fin stack
        hide(ob)
for o in group('Mechanical detail')+group('Split • indoor unit'):
    if base(o)=='Pearl service panel':
        mat=M['Moulded off-white polymer'].copy();mat.name='Pearl • showroom panel'
        sh=mat.node_tree.nodes.get('Principled BSDF').inputs
        sh['Roughness'].default_value=.16;sh['Coat Weight'].default_value=.36;sh['Coat Roughness'].default_value=.11
        replace(o,mat)
for n in M['Air • feathered cyan'].node_tree.nodes:
    if n.type=='EMISSION':n.inputs['Strength'].default_value=1.72
M['Hydrophilic fins'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.075,.211,.288,1)
for y in [8.092,8.116,8.14]:
    block('Screw well',(-3.781,y,2.026),(.005,.015,.015),bronzed,.002)
    block('Terminal slot',(-3.777,y,2.026),(.001,.009,.0015),ink,0)
for i in range(6):
    block('Stacked shield vent',(-3.792,8.11,2.078+i*.013),(.003,.043,.004),ink,.001)
for i in range(2):area('Strip reflection',(-1.87,5.95+.54*i,2.56),(-3.8,7.55,2.14),3.8,.34,1.42,(.69,.84,1),True)
# Final location dressing
col=collection('06 • Materials and street details')
for mat in M:
    if mat.name.startswith('Print /'):
        bs=mat.node_tree.nodes['Principled BSDF'].inputs
        # Limit contamination from the warm floodlights on the illuminated type.
        mat.node_tree.links.remove(bs['Base Color'].links[0])
        bs['Base Color'].default_value=(.002,.002,.002,1)
        if 'temp' not in mat.name:bs['Emission Strength'].default_value=1.19 if 'gautam' in mat.name else .8
# Quartz slab veins are evaluated in world space to wrap the three mitred pieces.
stoneMat=finish('Mont Blanc • honed quartzite',(.72,.68,.61),.262)
nt=stoneMat.node_tree
def node(kind,x,y):
    n=nt.nodes.new(kind);n.location=(x,y);return n
def link(a,b):nt.links.new(a,b)
xyz=node('ShaderNodeNewGeometry',-1360,0).outputs['Position']
n=node('ShaderNodeTexNoise',-1140,50);link(xyz,n.inputs['Vector'])
n.inputs['Scale'].default_value=1.55;n.inputs['Detail'].default_value=8;n.inputs['Roughness'].default_value=.63
warp=node('ShaderNodeVectorMath',-927,20);warp.operation='SCALE';warp.inputs['Scale'].default_value=.42
link(n.outputs['Color'],warp.inputs[0])
add=node('ShaderNodeVectorMath',-736,0);add.operation='ADD';link(xyz,add.inputs[0]);link(warp.outputs[0],add.inputs[1])
v=node('ShaderNodeTexVoronoi',-539,0);v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=.84
link(add.outputs[0],v.inputs['Vector'])
ramp=node('ShaderNodeValToRGB',-355,160);link(v.outputs['Distance'],ramp.inputs[0])
r=ramp.color_ramp;r.elements[0].color=(.091,.068,.047,1);r.elements[1].position=.24;r.elements[1].color=(.82,.779,.707,1)
for at,color in [(.005,(.24,.22,.204)),(.011,(.55,.545,.518)),(.043,(.69,.666,.64)),(.12,(.78,.76,.72))]:
    r.elements.new(at).color=(*color,1)
link(ramp.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
for o in list(s.objects):
    if base(o) in ('Full slab / face','Return mitre','Quartz worktop','Bench slab'):replace(o,stoneMat)
    if base(o) in ('Track wash','Linear diffuser','Ceiling fill'):o.data.energy*=.78
    if base(o) in ('Opal face','Sign bezel','Brass sign frame') and o.location.y>10:o.scale.z*=.908
    if o.name.startswith('Artwork / gautam'):
        k=.84 if o.location.y>10 else .8;o.scale.x*=k;o.scale.z*=k
    if base(o) in ('Limestone path','Side colonnade','Canopy beam'):hide(o)
    if base(o)=='Linen panel':replace(o,M['Clay brushed panels'])
    if base(o)=='Sign bezel':replace(o,bronze)
    if base(o) in ('High glazing cap','Transom shadow'):replace(o,bronzed)
    if base(o)=='Floating bench':replace(o,bronzed)
    if base(o)=='Planter uplight':o.data.energy*=.34
    if base(o)=='Soffit inlay':replace(o,bronzed)
# Return doors and walnut lining give the empty aisle a finished end.
for i in range(24):
    x=2.18+i*.087
    block('Meeting room battens',(x,14.015,2.868),(.062,.11,.722),bronzed)
for i in range(25):
    block('Walnut end screen',(4.161,10.482+i*.059,1.6),(.1,.04,3.16),bronze if i in (0,24) else bronzed)
for j in range(4):
    block('Meeting ledge',(3.963,11.188,1.08+j*.504),(.408,1.455,.035),bronzed)
    block('Meeting ledge diffuser',(3.816,11.188,1.055+j*.504),(.024,1.42,.01),led)
# Ground plane beyond the window wraps around the building. Full-height
# neighbours, landscape beds and floor joints give grazing reflections.
slate=finish('Street • slate',(.13,.125,.118),.55)
glazed=finish('Adjacent shop • glass',(.058,.103,.145),.146,.63)
for side in [-1,1]:
    block('Walkway',(side*10,8.26,-.16),(11.3,16.52,.116),slate)
    for i in range(4):
        x=side*(6.41+2.65*i)
        block('Adjacent shop',(x,5.64,3.34),(2.64,6.78,7.2),glazed,.025)
        for z in (0,3.22,6.15):
            block('Lintel',(x,2.22,z),(2.639,.23,.185),ink)
        for n in [-1,1]:
            block('Adjacent mullion',(x+n*1.296,2.23,3.22),(.046,.122,6.31),bronzed)
        block('Shop canopy',(x,1.94,3.14),(2.644,.82,.122),bronzed)
        block('Shop canopy light',(x,1.85,3.07),(2.47,.026,.012),led)
    block('Tree bed',(side*5.11,.986,.152),(1.032,1.46,.5),slate,.027)
    block('Tree bed soil',(side*5.11,.987,.401),(.97,1.401,.029),ink)
    for i in range(3):
        for o in plants:
            if 'leaves' in o.name and o.location.x>2 and o.location.y<0:
                c=duplicate(o,(0,0,0));c.location=(side*(5.11+.11*(i-1)),.56+.41*i,.41+i*.14)
                c.scale*=.968+.199*i;c.rotation_euler.z+=1.4*i
    for j in range(6):
        block('Paving joint',(side*5.45,-.21-j*1.24,-.096),(10.45,.005,.002),slate,0)
    for z in (1.96,2.81,3.81,4.94,5.38):
        for o in plants:
            if 'leaves' in o.name and o.location.x>2 and o.location.y<0:
                c=duplicate(o,(0,0,0));c.location=(side*6.07,-4.61,z)
                c.scale*=1.91;c.rotation_euler.z+=z
    block('Street tree',(side*6.07,-4.61,1.49),(.21,.19,3.22),bronzed,.08)
    area('Evening wash',(side*4.7,-2.29,3.17),(side*4.55,.24,.69),65,1.64,.93,soft)
s.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.445
O['Sky bounce'].data.energy=245
for o in group('Lighting'):
    if base(o)=='Sky bounce':o.data.energy=245
area('Overhead grazing',(-1.3,-2.3,4.3),(-1,-.8,.14),87,3.9,.4,soft)
area('Door graze',(1.23,-1.92,4.38),(.16,-.32,1.11),55,2.24,.31,soft)
for i in range(2):
    area('Warm wall wash',(-1.78+3.56*i,13.66,3.24),(-1.78+3.56*i,13.797,2.20),7,.78,.03,soft)
# Centre cassette and temper display brightness.
for m in [opal,porcelain]:
    bs=m.node_tree.nodes['Principled BSDF'].inputs;bs['Emission Strength'].default_value=.94

# Natural quartz veining with a quiet background, plus a dressed sample library.
r.elements[0].color=(.344,.316,.287,1)
r.elements[1].color=(.49,.453,.406,1)
warp.inputs['Scale'].default_value=.58
v.inputs['Scale'].default_value=.621
next(node for node in nt.nodes if node.type=='TEX_NOISE').inputs['Scale'].default_value=2.279
for j in range(3):
    z=1.10+j*.504
    for k in range(4+j):
        h=.207+.046*math.cos(5*k+j)
        y=10.641+.048*k+j*.278
        block('Material index',(3.881,y,z+h*.5),(.203,.047,h),[bronzed,'Petrol blue card stock','Ivory plaster',ink,'Rift-cut walnut'][(k+j)%5])
        block('Sample lettering',(3.777,y,z+h*.71),(.003,.029,.01),bronze)
    y=11.51 if j!=2 else 10.8
    block('Planter',(3.903,y,z+.073),(.187,.194,.144),'Travertine cladding',.022)
    sprig=duplicate(O['potted_plant_02_leaves.008'],(0,0,0))
    sprig.location=(3.913,y,z+.143);sprig.rotation_euler.z=j*1.355
    sprig.scale*=1.48
# Soften hot spots on the outer lacquer and add a tinted, flush readout.
for ob in list(s.objects):
    if base(ob)=='Split edge':ob.visible_glossy=False
    if base(ob)=='Artwork / temp':ob.location.x+=.0022
    if base(ob)=='Strip reflection':ob.data.energy=.93
    if base(ob)=='Street tree':ob.hide_render=True
disp=block('Indicator / smoked acrylic',(-3.7402,8.047,2.128),(.0019,.124,.056),finish('Dark LCD',(.035,.052,.071),.19),.002)
disp.parent=hinge;disp.matrix_parent_inverse=hinge.matrix_world.inverted()
# The entry sits six centimetres above the promenade.
for side in [-1,1]:
    block('Granite landing',(side*3.301,-.53,-.074),(2.665,1.11,.068),slate,.012)
    block('Landing light',(side*3.301,-1.091,-.063),(2.63,.019,.012),led)
    area('Portal warm wash',(side*2.165,.673,2.98),(side*1.96,-.22,.51),25,.325,.48,soft)
    area('Glass glint',(side*7.22,-4.47,4.58),(side*1.76,0,1.46),42,1.48,2.1,day,True)
# Fine secondary wires set into the two outdoor guards.
for z in (.67,1.55):
    for i in range(-10,11):
        y=.0177*i
        length=math.sqrt(.194**2-y*y)
        block('Fan guard / return',(-3.579,3.26+y,z),(.0022,.0023,length*2),'Brushed aluminium',.0007)
    for y in (2.729,3.554):
        block('Case fold',(-3.654,y,z),(.012,.004,.502),'Brushed aluminium',.001)
col=collection('05 • Continuous camera')
# Copy the opening, mechanical and airflow curves onto a shorter product chapter.
# Source actions and the first tour remain available in the separate review file.
def retime(o,orig_start,begin,factor):
    for layer in o.animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    for k in fc.keyframe_points:
                        for v in (k.co,k.handle_left,k.handle_right):v.x=begin+(v.x-orig_start)*factor
                    fc.update()
for name in ['Service hinge','Air curtain','Discharge pivot']:retime(O[name],190,156,.638)
for name in ['DoorLeft','DoorRight']:retime(O[name],38,25,.76)
# Center-weighted Hermite path in world coordinates. Yaw and pitch are independent
# of dolly distance so a change of subject cannot flip the roll axis.
cam=O.new('03 • Gallery tour',D.cameras.new('Gallery / 36 mm gate'))
col.objects.link(cam);cam.data.clip_start=.028;cam.data.clip_end=120
cam.data.dof.use_dof=False;s.camera=cam
# Frame, position, subject, focal length.
shots=[
 (1,(-2.83,-10.56,1.64),(.0,.14,2.53),28.65),
 (14,(-1.93,-8.34,1.67),(0,.25,2.29),28.7),
 (29,(-.49,-3.66,1.59),(0,3.9,1.76),26.5),
 (40,(-.06,-.69,1.56),(-.06,10.1,1.55),24.7),
 (53,(.24,3.49,1.53),(0,12.6,1.63),23),
 (67,(.75,6.92,1.47),(.02,13.38,1.53),28),
 (74,(.86,7.58,1.46),(.23,13.38,1.57),28.7),
 (85,(-.06,7.43,1.6),(3.96,10.39,1.78),24),
 (97,(-.76,6.57,1.65),(4,6.92,1.76),24.5),
 (105,(-.81,6.21,1.66),(4,7.56,1.8),25.6),
 (121,(.05,6.51,1.56),(0,13.89,1.64),24),
 (135,(.34,7.77,1.47),(-3.69,9.73,1.37),30),
 (145,(-.73,7.97,1.656),(-3.82,7.89,1.98),34),
 (157,(-2.05,7.98,1.906),(-3.78,7.55,2.06),34),
 (169,(-2.12,7.76,1.955),(-3.79,7.55,2.104),35),
 (182,(-2.16,7.37,2.01),(-3.79,7.567,2.129),35.8),
 (190,(-2.124,7.197,1.974),(-3.79,7.6,2.122),35.4),
 (199,(-1.95,7.16,1.824),(-3.79,7.55,2.042),33.7),
 (211,(-.94,7.12,1.664),(-3.76,7.55,1.846),30.3),
 (220,(-.29,6.73,1.55),(-3.84,7.08,1.74),28),
 (232,(-.905,5.11,1.54),(-3.91,5.3,2.029),30.7),
 (244,(-1.94,3.55,1.434),(-3.19,3.13,2.988),24.4),
 (250,(-2.07,3.264,1.446),(-3.19,3.1,3.0),24.4),
 (263,(-2.136,2.81,1.265),(-3.741,3.138,1.53),38.4),
 (269,(-2.019,2.785,1.187),(-3.74,3.14,1.45),35.7),
 (282,(-.67,3.953,1.43),(-3.72,9.62,1.594),24.4),
 (294,(-1.25,4.67,1.52),(.74,12.03,1.588),22.9),
 (301,(-1.58,5.049,1.439),(1.38,11.74,1.498),21.8)]
def key(row):
    f,p,t,lens=row
    x,y,z=Vector(t)-Vector(p)
    return (f,(*p,pi/2+math.atan2(z,math.hypot(x,y)),math.atan2(-x,y),lens))
keys=list(map(key,shots))
def tangent(i,k):
    def slope(j):return (keys[j+1][1][k]-keys[j][1][k])/(keys[j+1][0]-keys[j][0])
    if i==0:return slope(i)*.55
    if i==len(keys)-1:return slope(i-1)*.27
    a,b=slope(i-1),slope(i)
    return 0 if a*b<=0 else 2*a*b/(a+b)
for j in range(len(keys)-1):
    a,left=keys[j];b,right=keys[j+1];h=b-a
    for f in range(a,b+int(b==301)):
        u=(f-a)/h;v=1-u
        value=[x*(1+2*u)*v*v+y*(1+2*v)*u*u+h*u*v*(v*tangent(j,k)-u*tangent(j+1,k)) for k,(x,y) in enumerate(zip(left,right))]
        cam.location=value[:3];cam.rotation_euler=(value[3],0,value[4]);cam.data.lens=value[5]
        cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_euler',frame=f);cam.data.keyframe_insert('lens',frame=f)
s.timeline_markers.clear()
for n,f in [('Street',1),('Doors',37),('Reception',71),('Brand wall',97),('Main showroom',121),('Tower',135),('Split',157),('Inspection',182),('Airflow',216),('Duct',232),('Cassette',247),('Condenser',265),('Lounge',301)]:
    s.timeline_markers.new(n,frame=f)
s.frame_set(1)
configure()
s.render.resolution_percentage=100;s.render.resolution_x=1920;s.render.resolution_y=1080
s.render.fps=30;s.render.use_motion_blur=False
s.cycles.samples=128;s.cycles.adaptive_threshold=.024;s.cycles.adaptive_min_samples=12
s.cycles.max_bounces=8;s.cycles.diffuse_bounces=3;s.cycles.glossy_bounces=4
s.cycles.sample_clamp_indirect=9;s.cycles.tile_size=2048
s.cycles.denoising_use_gpu=True
s.cycles.use_animated_seed=False
s.world.cycles.sampling_method='MANUAL';s.world.cycles.sample_map_resolution=1024
s.view_settings.exposure=.06
s.view_settings.look='AgX - Medium High Contrast'
s.render.filter_size=1.14
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.render.image_settings.color_depth='8';s.render.image_settings.compression=12
s.render.filepath='//frames/'
bpy.context.view_layer.update()
assert not [f for f in bpy.utils.blend_paths(absolute=True) if f and not Path(f).exists()]
bpy.ops.wm.save_as_mainfile(filepath=str(root/'gautam_showroom.blend'),compress=True,relative_remap=True)

