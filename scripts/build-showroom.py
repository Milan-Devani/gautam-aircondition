"""Build the reference-based showroom GLB with Blender's Python runtime.

Run from the workspace with Blender in background mode or with Blender's bpy
wheel installed. Dimensions below use the same metre scale and axes as Three.js.
"""

from array import array
from collections import defaultdict
from math import ceil, cos, pi, sin, sqrt
from os import environ
from pathlib import Path
from random import Random

import bpy
import bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
DEST = Path(environ.get("GAUTAM_SHOWROOM_GLB", str(ROOT / "public" / "models" / "showroom" / "gautam-showroom.glb")))
rng = Random(408)
bpy.ops.wm.read_factory_settings(use_empty=True)

batches = defaultdict(list)
active_zone = "Facade"
active_parent = None


def xyz(point):
    return (point[0], -point[2], point[1])


def linear(channel):
    return channel / 12.92 if channel < 0.04045 else ((channel + 0.055) / 1.055) ** 2.4


def material(name, hex_color, roughness=0.5, metal=0, emission=0):
    color = tuple(linear(int(hex_color[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    if emission:
        shader.inputs["Emission Color"].default_value = color
        shader.inputs["Emission Strength"].default_value = emission
    return mat


charcoal = material("Charcoal aluminium", "252728", .34, .51)
fascia = material("Satin fascia", "1e2022", .40, .37)
silver = material("Brushed aluminium", "85878b", .28, .73)
chrome = material("Polished door hardware", "b9b8b0", .19, .82)
stone = material("Travertine cladding", "d5c4ae", .76)
stone_dark = material("Dark limestone", "786c62", .83)
floor = material("MarbleFloor", "d5c7b4", .26)
paving = material("OutdoorPavement", "aca99e", .83)
asphalt = material("Road surface", "464744", .93)
ivory = material("Ivory plaster", "e8dece", .78)
ceiling_paint = material("Warm white ceiling paint", "ece6db", .93)
casing = material("Moulded off-white polymer", "e9e5dc", .32)
plastic_dark = material("Dark air channels", "222627", .68)
panel = material("Graphite display panels", "353431", .45, .11)
walnut = material("Rift-cut walnut", "a5815f", .52)
fabric = material("Woven upholstery", "8c8171", .92)
stitch = material("Upholstery piping", "847665", .75)
desk_metal = material("Satin bronze reception front", "585048", .42, .61)
coil_metal = material("Evaporator fins", "777d7d", .53, .61)
rubber = material("Moulded rubber fittings", "353633", .84)
readout = material("Tinted indicator lens", "343e44", .26, .18)
status = material("Temperature display segments", "c1d7dc", .40, 0, .7)
tire = material("Rubber and anti-slip mat", "242627", .92)
warm = material("Warm light diffusers", "ffdb9a", .29, 0, 3.4)
white = material("Backlit lettering", "eef3f9", .31, .08, 1.65)
wave_blue = material("Gautam emblem light blue", "24b6eb", .29, .15, .43)
wave_dark = material("Gautam emblem cobalt", "083bc9", .29, .16, .39)
glass = material("StorefrontGlass", "b4d5df", .12, .02)
signage = material("Display lettering", "e3e2dc", .55, 0, .25)
dark_soil = material("Potting soil", "332a20", .99)
plant_stem = material("Plant stems", "526730", .68)
plant_vein = material("Leaf midribs", "667938", .55)
plant_materials = [material(f"Plant foliage {i}", green, .47) for i, green in enumerate(
    ("29451b", "3d571d", "4e651f", "36551d", "657a2b")
)]
for leaf in plant_materials:
    leaf.use_backface_culling = False
contact = material("ContactShade", "464038", 1)
uv_scale = {stone: 3.0, ivory: 3.6, panel: 4.7, walnut: 1.1, fabric: .28, floor: 3.20}


def capture(obj, mat):
    if obj.type in {"MESH", "FONT", "CURVE"}:
        obj.data.materials.append(mat)
    if active_parent is not None:
        obj.parent = active_parent
    batches[(active_zone, active_parent, mat)].append(obj)
    return obj


def mesh(name, vertices, faces, mat, uv=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata([xyz(v) for v in vertices], [], faces)
    data.update()
    if uv:
        layer = data.uv_layers.new(name="UVMap")
        for poly in data.polygons:
            for index in poly.loop_indices:
                layer.data[index].uv = uv[data.loops[index].vertex_index]
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return capture(obj, mat)


def cube(name, p, dims, mat, radius=0.0, angle=0.0):
    width, height, depth = dims
    vertices = [(dx * width / 2, dy * height / 2, dz * depth / 2)
                for dx, dy, dz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
                                   (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    faces = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(2,3,7,6),(0,4,7,3),(1,2,6,5)]
    obj = mesh(name, vertices, faces, mat)
    obj.location = xyz(p)
    obj.rotation_euler.z = angle
    if mat in uv_scale:
        scale = uv_scale[mat]
        layer = obj.data.uv_layers.new(name="UVMap")
        for face in obj.data.polygons:
            for index in face.loop_indices:
                x, z, y = obj.data.vertices[obj.data.loops[index].vertex_index].co
                if abs(face.normal.x) > .5:
                    u, v = -z + p[2], y + p[1]
                elif abs(face.normal.y) > .5:
                    u, v = x + p[0], y + p[1]
                else:
                    u, v = x + p[0], -z + p[2]
                layer.data[index].uv = (u / scale, v / scale)
    if radius:
        bevel = obj.modifiers.new("Machined edges", "BEVEL")
        bevel.width = radius
        bevel.segments = 3 if radius >= .025 else 2
        bevel.affect = "EDGES"
        bevel.harden_normals = True
        normals = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        normals.keep_sharp = True
    return obj


def cylinder(name, p, radius, length, mat, axis="y", top=None, segments=18):
    if top is None:
        top = radius
    ring = []
    for y, r in [(-length / 2, radius), (length / 2, top)]:
        for i in range(segments):
            a = 2 * pi * i / segments
            x, z = r * cos(a), r * sin(a)
            ring.append((x, y, z) if axis == "y" else (x, -z, y) if axis == "z" else (y, -x, z))
    faces = [tuple(range(segments)), tuple(reversed(range(segments, 2 * segments)))]
    faces += [(i, i + segments, (i + 1) % segments + segments, (i + 1) % segments) for i in range(segments)]
    obj = mesh(name, ring, faces, mat)
    obj.location = xyz(p)
    for poly in list(obj.data.polygons)[2:]:
        poly.use_smooth = True
    return obj


font_path = Path("C:/Windows/Fonts/segoeui.ttf")
font_bold_path = Path("C:/Windows/Fonts/segoeuib.ttf")
normal_font = bpy.data.fonts.load(str(font_path)) if font_path.exists() else None
bold_font = bpy.data.fonts.load(str(font_bold_path)) if font_bold_path.exists() else None


def text(label, p, size, mat=white, side=False, bold=False):
    obj_data = bpy.data.curves.new(label, "FONT")
    obj_data.body = label
    obj_data.size = size
    obj_data.align_x = "CENTER"
    obj_data.align_y = "CENTER"
    obj_data.extrude = .0025
    obj_data.resolution_u = 5
    if bold_font and bold:
        obj_data.font = bold_font
    elif normal_font:
        obj_data.font = normal_font
    obj = bpy.data.objects.new(label, obj_data)
    bpy.context.collection.objects.link(obj)
    obj.location = xyz(p)
    obj.rotation_euler = (pi / 2, 0, pi / 2 if side else 0)
    capture(obj, mat)


def logo(center, scale):
    for idx, mat in enumerate((wave_blue, wave_dark)):
        points = []
        for i in range(25):
            t = i / 24
            x = center[0] + (t - .5) * scale
            y = center[1] + (sin((t - .5) * pi) * .17 - idx * .10) * scale
            width = sin(t * pi) ** .82 * .14 * scale
            points.extend([(x,y + width,center[2] + idx * .003),
                           (x,y - width,center[2] + idx * .003)])
        quads = [(i * 2, i*2+1, (i+1)*2+1, (i+1)*2) for i in range(24)]
        emblem = mesh("Dimensional wave emblem", points, quads, mat)
        backing = emblem.modifiers.new("Enamel faced emblem", "SOLIDIFY")
        backing.thickness = .019 * scale
        edge = emblem.modifiers.new("Polished edge", "BEVEL")
        edge.width = .003 * scale
        edge.segments = 2


def stroke(name, points, radius, mat):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 1
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, position in zip(spline.points, points):
        point.co = (*xyz(position), 1)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    capture(obj, mat)


def surface(name, x_min, x_max, y, z_far, z_near, mat, tile):
    step = .28 if mat == floor else .56
    columns = ceil((x_max - x_min) / step)
    rows = ceil((z_near - z_far) / step)
    points = [(x_min + (x_max - x_min) * i / columns, y, z_near + (z_far - z_near) * j / rows)
              for j in range(rows + 1) for i in range(columns + 1)]
    faces = []
    for j in range(rows):
        for i in range(columns):
            index = j * (columns + 1) + i
            faces.append((index, index+1, index+columns+2, index+columns+1))
    mesh(name, points, faces, mat, [(x/tile, -z/tile) for x,_,z in points])


surface("Polished showroom floor", -4.46, 4.46, -.006, -14.3, .06, floor, 4.12)
active_zone = "Street"
surface("Exterior paving", -14, 14, -.054, .04, 9.0, paving, 2.5)
surface("Asphalt", -28, 28, -.123, 8.9, 25, asphalt, 4)
cube("Granite kerb", (0,-.092,8.86), (22,.14,.26), stone, .025)
cube("Entrance threshold", (0,-.011,.085), (8.7,.045,.26), silver, .012)
cube("Ribbed entrance mat", (0,-.031,.85), (2.7,.035,.86), tire, .02)
for i in range(20):
    cube("Mat rib", (0,-.01,.45+i*.039), (2.63,.009,.009), charcoal)

active_zone = "Facade"
cube("Signage carrier", (0,4.015,.075), (9.72,1.27,.48), fascia, .022)
cube("Canopy leading lip", (0,3.34,.285), (9.72,.105,.62), charcoal, .012)
cube("Canopy underside", (0,3.293,.1), (9.51,.038,.39), stone_dark, .008)
for x in [-3.73,-2.21,-.74,.74,2.21,3.73]:
    cylinder("Exterior recessed fixture", (x,3.266,.24), .069,.02,warm)
for x in [-4.50,4.50]:
    cube("Aluminium storefront pier", (x,1.695,-.09), (.53,3.39,.51), charcoal, .02)
    cube("Stone pilaster outer edge", (x + (-.3 if x < 0 else .3),1.78,-.144), (.24,3.56,.54), stone, .018)
for x in [-6.32,6.32]:
    cube("Adjacent building", (x,3.11,-.57), (2.73,6.42,.98), stone, .025)
    for y in [1.11,2.34,3.57,4.81,6.04]:
        cube("Stone panel joint", (x,y,-.063), (2.71,.022,.008), stone_dark)
cube("Upper facade wall", (0,5.33,-.42), (9.78,2.9,.48), stone, .022)
cube("Storefront granite riser", (0,-.042,.038), (9.63,.073,.295), stone_dark, .014)
for x in [-3.45,-1.72,0,1.72,3.45]:
    cube("Clerestory pane", (x,5.13,-.163), (1.62,1.86,.038), charcoal, .018)
    cube("Clerestory reflection", (x,5.13,-.137), (1.50,1.72,.017), glass, .005)
logo((-3.04,3.96,.335),1.42)
text("GAUTAM",(0,4.065,.327),.95,white,bold=True)
text("AIR CONDITION",(0,3.59,.329),.34,white,bold=True)
for x in (-1.03,1.03):
    cube("Sign subtitle rule",(x,3.59,.331),(.27,.013,.008),white,.004)
text("The Total Cooling Solution",(3.45,3.98,.329),.153,white)
text("Est. 2018",(3.45,3.72,.329),.146,white)
cube("Letterpress motto rule",(3.45,3.84,.329),(1.30,.012,.013),silver)
cube("Fascia panel joint",(1.98,3.85,.329),(.011,.87,.009),charcoal)
icons = [
    [[(-.075, 0), (0, .067), (.075, 0)], [(-.055,.01),(-.055,-.068),(-.017,-.068),(-.017,-.024),(.017,-.024),(.017,-.068),(.055,-.068),(.055,.01)]],
    [[(.063*cos(i*pi/4), .063*sin(i*pi/4)) for i in range(9)],
     [(.024*cos(i*pi/8), .024*sin(i*pi/8)) for i in range(17)]],
    [[(-.056,-.060),(.064,.062)], [(.056,-.060),(-.064,.062)],
     [(.064,.062),(.079,.044),(.068,.022)], [(-.064,.062),(-.079,.044),(-.068,.022)]],
    [[(.063*cos(i*pi/12), .055*sin(i*pi/12)) for i in range(13)],
     [(-.063,.005),(-.063,-.042),(-.045,-.045),(-.045,-.012)],
     [(.063,.005),(.063,-.049),(.029,-.069),(.008,-.069)]],
]
for i,label in enumerate(("Sales", "Service", "Installation", "Support")):
    y = 2.59 - i*.55
    text(label,(-4.5,y,.177),.10,white)
    for outline in icons[i]:
        stroke(label + " pictogram", [(-4.5+x,y+.177+dy,.179) for x,dy in outline], .007, white)

for side in (-1,1):
    x = side * 2.93
    cube("Fixed glass sidelight", (x,1.65,.016), (2.28,3.19,.022), glass, .005)
    for col in (side * 1.77, side * 4.11):
        cube("Glazing mullion", (col,1.65,.023), (.039,3.29,.09), charcoal, .006)
    cube("Fixed glazing cill", (x,.035,.025), (2.33,.07,.095), silver, .006)
cube("Sliding door track", (0,3.27,.043), (3.58,.095,.137), charcoal, .012)
cube("Overhead sensor", (0,3.235,.135), (.20,.055,.06), plastic_dark, .013)

for side,name in ((-1,"DoorLeft"),(1,"DoorRight")):
    active_zone = name
    door = bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(door)
    door.location = xyz((side * .865, 0, .083))
    active_parent = door
    cube("Tempered sliding pane", (0,1.623,0), (1.70,3.18,.019), glass, .006)
    for x in [-.85,.85]:
        cube("Sliding door stile", (x,1.624,.003), (.031,3.21,.055), chrome, .006)
    for y in [.02,3.22]:
        cube("Sliding door rail", (0,y,.003), (1.73,.041,.058), chrome, .005)
    x = -side*.70
    for z in [-.056,.057]:
        cylinder("Stainless pull handle", (x,1.17,z), .017,.91,chrome, segments=24)
    for y in [.77,1.55]:
        cylinder("Handle mounting posts", (x,y,0), .014,.13,chrome,"z",segments=12)
    active_parent = None

active_zone = "RoomShell"
cube("Back wall", (0,1.65,-14.22), (8.91,3.37,.26), ivory)
cube("West wall", (-4.35,1.65,-7.11), (.25,3.38,14.22), ivory)
cube("East wall", (4.35,1.65,-7.11), (.25,3.38,14.22), ivory)
cube("Interior ceiling", (0,3.438,-7.1), (8.76,.21,14.25), ceiling_paint)
for x in [-4.12,4.12]:
    cube("Brushed side skirting", (x,.052,-7.1), (.13,.102,14.17), silver, .014)
for x in [-2.09,2.09]:
    cube("Recessed perimeter channel", (x,3.323,-7.02), (.18,.045,13.78), stone_dark, .016)
    cube("Perimeter light lens", (x,3.291,-7.02), (.057,.018,13.7), warm, .005)
for side in (-1,1):
    cube("Recessed display ceiling wash", (side*3.98,3.198,-7.17), (.045,.021,12.33), warm, .004)
    cube("Plinth LED channel", (side*4.03,.071,-7.12), (.014,.013,12.02), warm, .004)
for x in [-3.21,3.21]:
    cube("Black lighting track", (x,3.306,-6.95), (.043,.035,13.54), charcoal, .006)
    for z in [-.59,-1.59,-2.63,-3.68,-4.72,-5.76,-6.81,-7.84,-8.88,-9.93,-10.97,-12.02,-13.12]:
        cylinder("Track spotlight barrel", (x,3.246,z), .038,.093,charcoal,segments=12)
        cylinder("Spotlight lens", (x,3.199,z), .029,.009,warm,segments=12)
for x in [-.93,.93]:
    for z in [-.88,-2.61,-4.33,-6.06,-7.79,-9.52,-11.26,-13.0]:
        cylinder("Ceiling downlight trim", (x,3.316,z),.063,.015,silver,segments=16)
        cylinder("Ceiling downlight lens", (x,3.305,z),.052,.008,warm,segments=16)

BAYS = [(-3.1, "CASSETTE AC"),(-5.32,"DUCTED AC"),(-7.55,"SPLIT AC"),(-9.76,"TOWER AC")]
for index,(z,label) in enumerate(BAYS):
    active_zone = f"WestBay{index}"
    cube("Fitted charcoal panel", (-4.15,1.63,z), (.082,2.98,2.10), panel, .023)
    for dz in [-1.07,1.07]:
        cube("Narrow aluminium bay joint", (-4.087,1.63,z+dz), (.045,3.01,.052), silver, .008)
    cube("Backlit category plaque", (-4.089,.98,z), (.063,.28,1.39), fascia, .021)
    text(label,(-4.05,.98,z),.136,signage,side=True,bold=True)
    cube("Low display plinth", (-3.9,.16,z), (.59,.29,1.88), stone, .035)
    cube("Display plinth rim", (-3.90,.314,z), (.61,.033,1.85), silver, .008)

active_zone = "Outdoor unit display"
cube("Condenser display backing", (-4.15,1.63,-1.43), (.08,2.97,1.12), panel, .02)
cube("Condenser platform", (-3.94,.132,-1.43), (.53,.25,1.05), stone, .026)
for y in (.57, 1.45, 2.31):
    z = -1.48
    cube("Condenser cabinet", (-3.99,y,z), (.42,.53,.89), casing, .024)
    cylinder("Recess behind fan grille", (-3.77,y,z-.12), .20,.027,plastic_dark,"x",segments=40)
    cylinder("Condenser impeller hub", (-3.74,y,z-.12), .052,.030,coil_metal,"x",segments=24)
    for radius in (.066,.092,.118,.144,.17,.194):
        points = [(-3.718,y+radius*cos(i*pi/18),z-.12+radius*sin(i*pi/18)) for i in range(37)]
        stroke("Wire fan guard", points, .0035, silver)
    for j in range(7):
        cube("Condenser side vent", (-3.76,y-.15+j*.05,z+.24), (.022,.012,.19), plastic_dark,.003)
    cube("Condenser service cover", (-3.759,y+.17,z+.25), (.026,.078,.18), casing,.009)

active_zone = "Cassette"
z = BAYS[0][0]
cube("Cassette galvanized chassis", (-3.19,3.215,z), (.89,.196,.89), silver, .026)
cube("Cassette ceiling bezel", (-3.19,3.105,z), (1.02,.128,1.02), casing, .047)
cube("Cassette return filter frame", (-3.19,3.035,z), (.614,.018,.614), rubber, .026)
cube("Cassette dark inlet", (-3.19,3.022,z), (.58,.020,.58), plastic_dark, .019)
for i in range(23):
    d=-.275+i*.025
    cube("Cassette grille rib", (-3.19+d,3.009,z), (.009,.023,.574), casing, .002)
for i in range(8):
    cube("Intake grille crossbar", (-3.19,3.005,z-.257+i*.073), (.565,.007,.008), casing, .002)
for side in (-1,1):
    cube("Cassette discharge aperture", (-3.19+side*.418,3.041,z), (.106,.027,.69), plastic_dark, .021)
    cube("Cassette discharge flap", (-3.19+side*.435,3.025,z), (.044,.015,.64), casing, .006)
    cube("Cassette discharge aperture", (-3.19,3.041,z+side*.418), (.69,.027,.106), plastic_dark, .021)
    cube("Cassette discharge flap", (-3.19,3.025,z+side*.435), (.64,.015,.044), casing, .006)
cube("Cassette service indicator", (-3.59,3.039,z+.406), (.075,.008,.035), readout,.006)
cube("Cassette status light", (-3.59,3.033,z+.406), (.013,.004,.009), status,.002)

active_zone = "Duct"
z = BAYS[1][0]
cube("Seamed galvanised duct housing", (-3.89,2.12,z), (.52,.49,1.63), silver, .024)
cube("Rectangular discharge throat", (-3.615,2.12,z), (.045,.365,1.46), plastic_dark, .016)
for i in range(54):
    cube("Duct heat exchanger fin", (-3.588,2.12,z-.704+i*.0265), (.008,.342,.006), coil_metal)
for i in range(9):
    cube("Duct louver", (-3.566,1.967+i*.038,z), (.036,.011,1.415), charcoal, .003)
for dz in [-.503,0,.503]:
    cube("Grille support rib", (-3.582,2.12,z+dz), (.026,.358,.013), plastic_dark, .003)
cube("Sealed duct inspection panel", (-3.89,2.371,z), (.385,.027,1.33), coil_metal, .009)
for sign in (-1,1):
    cube("Duct flange", (-3.58,2.12+sign*.229,z), (.073,.033,1.63), chrome, .004)
    cube("Side flange", (-3.58,2.12,z+sign*.778), (.074,.46,.032), chrome, .004)
    for y in [1.93,2.11,2.30]:
        cylinder("Duct flange fastener", (-3.536,y,z+sign*.779),.014,.012,chrome,"x",segments=8)
for y in [1.91,2.33]:
    for dz in [-.60,-.33,.33,.60]:
        cylinder("Duct fastener",(-3.539,y,z+dz),.012,.012,chrome,"x",segments=8)

active_zone = "Tower"
z = BAYS[3][0]
cube("Tower body", (-3.77,1.185,z), (.44,1.74,.63), casing, .078)
cube("Tower removable front skin", (-3.55,1.17,z), (.071,1.67,.56), casing, .030)
cube("Tower intake outlet surround", (-3.534,1.65,z), (.065,.73,.50), plastic_dark, .052)
for i in range(11):
    cube("Tower vertical outlet vane", (-3.491,1.65,z-.212+i*.0424), (.02,.60,.009), rubber, .002)
for i in range(10):
    cube("Tower discharge blade", (-3.47,1.365+i*.067,z), (.03,.022,.438), coil_metal, .006)
for i in range(12):
    cube("Lower intake seam", (-3.505,.53+i*.040,z), (.015,.008,.43), rubber, .003)
cube("Tower display inset",(-3.506,1.19,z),(.029,.15,.145),readout,.017)
text("24",(-3.488,1.213,z),.067,status,side=True)
for dz in (-.035, 0, .035):
    cylinder("Tower touch control", (-3.488,1.155,z+dz), .009,.006, status, "x", segments=12)
cube("Tower base",(-3.75,.326,z),(.49,.058,.70),casing,.022)

for index,z in enumerate([-2.54,-4.76,-6.98,-9.2,-11.42]):
    active_zone=f"EastBay{index}"
    cube("East product wall", (4.15,1.68,z), (.071,2.96,2.08), panel, .021)
    cube("Display side inlay", (4.098,1.68,z-1.03), (.03,2.98,.036), warm, .006)
    for row, y in enumerate([1.36,2.11,2.76]):
        width = 1.06 + ((index*2+row) % 5) * .045
        height = .285 + ((index+row) % 3) * .022
        cube("Wall mounted display cabinet", (3.951,y,z), (.32,height,width), casing, .055)
        cube("Split front moulding", (3.786,y+.018,z), (.033,height*.73,width-.026), casing, .016)
        cube("Dark outlet seam", (3.783,y-.081,z), (.029,.054,width-.085), plastic_dark, .012)
        for blade in range(2):
            cube("Split discharge louver", (3.76,y-.07-blade*.021,z), (.019,.009,width-.13), coil_metal,.003)
        for grille in range(6):
            cube("Split top intake", (3.948,y+height*.498,z+(grille-2.5)*width*.13), (.114,.008,.008), rubber,.002)
        cube("Small status display", (3.765,y+.024,z-width*.32), (.009,.020,.065), readout, .004)
        cube("Indicator light", (3.758,y+.024,z-width*.32), (.008,.006,.015), status, .002)

active_zone = "Reception"
cube("Reception backplate", (0,1.74,-13.99), (4.16,3.37,.22), charcoal, .019)
for i in range(57):
    cube("Walnut reception fluting", (-2.01+i*.072,1.74,-13.831), (.041,3.26,.061), walnut, .007)
for x in [-2.15,2.15]:
    cube("Reception corner lighting", (x,1.72,-13.82), (.021,3.33,.04), warm, .004)
logo((0,2.685,-13.765),.94)
text("GAUTAM",(0,2.24,-13.759),.35,white,bold=True)
text("AIR CONDITION",(0,1.98,-13.759),.158,white,bold=True)
cube("Bronze desk body",(0,.545,-12.76),(3.11,.83,.85),desk_metal,.034)
cube("Recessed toe kick",(0,.079,-12.79),(2.94,.148,.78),charcoal,.012)
cube("Desk base light", (0,.124,-12.339), (2.99,.021,.028), warm,.005)
cube("Countertop light", (0,.928,-12.332), (3.06,.024,.022), warm,.005)
cube("Walnut countertop", (0,1.00,-12.76), (3.20,.088,.93), walnut,.024)
cube("Task monitor aluminium back", (.44,1.27,-12.83), (.52,.32,.056), charcoal,.024)
cube("Task monitor riser", (.44,1.09,-12.86), (.055,.18,.048), silver,.008)
cube("Task monitor foot", (.44,1.036,-12.84), (.23,.025,.13), silver,.008)

active_zone = "Lounge"
for seat, (x,z,angle) in enumerate([(1.92,-9.94,.23),(3.23,-10.28,-1.0),(1.68,-11.51,2.23),(3.21,-11.73,2.94)]):
    def local(dx,y,dz):
        return (x+dx*cos(angle)+dz*sin(angle),y,z-dx*sin(angle)+dz*cos(angle))
    cube("Upholstered seat shell",local(0,.38,0),(.69,.26,.70),fabric,.116,angle)
    cube("Seat cushion",local(0,.497,.076),(.56,.112,.51),fabric,.09,angle)
    cube("Back cushion",local(0,.703,-.27),(.58,.59,.22),fabric,.105,angle)
    cube("Back shell",local(0,.684,-.345),(.68,.64,.159),fabric,.077,angle)
    stroke("Seat cushion welt", [local(dx,.48,dz) for dx,dz in [(-.24,-.13),(-.279,-.067),(-.279,.253),(-.234,.325),(.234,.325),(.279,.253),(.279,-.067),(.24,-.13)]], .0045, stitch)
    for sign in (-1,1):
        cube("Fabric arm",local(sign*.31,.59,-.047),(.173,.31,.56),fabric,.078,angle)
        cube("Piping at arm seam",local(sign*.26,.704,.093),(.013,.016,.31),stitch,.005,angle)
        for dz in [-.223,.227]:
            cylinder("Tapered walnut leg",local(sign*.219,.164,dz),.032,.271,walnut,top=.045,segments=12)
cylinder("Soft edge walnut table top",(2.44,.54,-10.87),.483,.067,walnut,segments=44)
cylinder("Table column",(2.44,.267,-10.87),.04,.49,charcoal)
cylinder("Weighted foot",(2.44,.025,-10.87),.245,.041,charcoal,segments=28)

active_zone = "Plants"
planters = [(-3.56,-.91,1), (3.61,-.72,1.06), (-2.06,-12.88,.82), (3.67,-12.87,.93)]
for plant_index, (x,z,s) in enumerate(planters):
    active_zone = f"Planter{plant_index}"
    cylinder("Tapered ceramic planter",(x,.20*s,z),.192*s,.39*s,casing,top=.243*s,segments=40)
    cylinder("Rolled ceramic rim",(x,.395*s,z),.243*s,.032*s,casing,segments=40)
    cylinder("Visible soil bed",(x,.416*s,z),.224*s,.014,dark_soil,segments=36)
    for i in range(31):
        heading = i*2.39996 + rng.uniform(-.22,.22)
        dx,dz = cos(heading),sin(heading)
        height = rng.uniform(.30,1.01)*s
        reach = rng.uniform(.12,.31)*s
        root = (.04*rng.uniform(-1,1),.414*s,.04*rng.uniform(-1,1))
        stalk = [(x+root[0]+dx*reach*t*t,root[1]+height*t,z+root[2]+dz*reach*t*t)
                 for t in [j/7 for j in range(8)]]
        stroke("Arching leaf petiole", stalk, rng.uniform(.0023,.0042)*s, plant_stem)
        bx,by,bz = stalk[-1]
        length = rng.uniform(.27,.51)*s
        width = length*rng.uniform(.20,.36)
        lift = rng.uniform(.24,.66)
        twist = rng.uniform(-.46,.46)
        vertices, midrib = [], []
        for j in range(13):
            t = j/12
            span = width*max(.012,sin(pi*t)**.79)*(1.16-.38*t)
            y = by + length*(lift*t - .46*t*t + .12*sin(pi*t))
            cx,cz = bx+dx*length*t,bz+dz*length*t
            midrib.append((cx,y+.002,cz))
            for k in range(5):
                side = (k-2)/2
                fold = -span*.34*abs(side) + span*side*twist
                ripple = length*.018*sin(j*1.75+i)*abs(side)*sin(pi*t)
                vertices.append((cx-dz*span*side, y+fold+ripple, cz+dx*span*side))
        faces = [(j*5+k,j*5+k+1,(j+1)*5+k+1,(j+1)*5+k) for j in range(12) for k in range(4)]
        leaf = mesh("Curved tropical leaf", vertices, faces, plant_materials[i%len(plant_materials)])
        for polygon in leaf.data.polygons:
            polygon.use_smooth = True
        stroke("Leaf central vein",midrib[1:-2], .0011*s, plant_vein)

# Contact decals are flat meshes named separately so their shader can feather
# shadows cheaply without running a second shadow-map pass over the props.
active_zone = "Ambient occlusion"
ground_shadows = [(x,z,.40*s) for x,z,s in planters]
ground_shadows += [(2.44,-10.87,.56),(1.92,-9.94,.45),(3.23,-10.28,.45),(1.68,-11.51,.45),(3.21,-11.73,.45)]
for x,z,radius in ground_shadows:
    decal=cube("Ground contact", (x,.003,z),(radius*2,.001,radius*2),contact)
    # Each decal needs its own local UV square.
    layer=decal.data.uv_layers.new(name="UVMap")
    for poly in decal.data.polygons:
        for loop in poly.loop_indices:
            point=decal.data.vertices[decal.data.loops[loop].vertex_index].co
            layer.data[loop].uv=(point.x/(radius*2)+.5, point.y/(radius*2)+.5)

# Merge only within spatial cells and shared materials. Door pieces retain
# their named moving roots and the renderer can still cull individual bays.
depsgraph = bpy.context.evaluated_depsgraph_get()
for (zone,parent,mat), objects in batches.items():
    if len(objects)==1:
        if objects[0].type=="MESH":
            continue
    result=bmesh.new()
    basis=parent.matrix_world.inverted() if parent else Matrix.Identity(4)
    for obj in objects:
        evaluated=obj.evaluated_get(depsgraph)
        data=bpy.data.meshes.new_from_object(evaluated,depsgraph=depsgraph)
        data.transform(basis @ obj.matrix_world)
        result.from_mesh(data)
        bpy.data.meshes.remove(data)
    data=bpy.data.meshes.new(f"{zone} / {mat.name}")
    result.to_mesh(data)
    result.free()
    data.materials.append(mat)
    obj=bpy.data.objects.new(data.name,data)
    bpy.context.collection.objects.link(obj)
    if parent: obj.parent=parent
    for original in objects: bpy.data.objects.remove(original,do_unlink=True)

# Ray-trace static diffuse occlusion at authoring time. AO stays anchored to
# the built surfaces in every camera view, with no per-frame CPU raycasting.
bpy.context.view_layer.update()
depsgraph = bpy.context.evaluated_depsgraph_get()
opaque = []
for obj in tuple(bpy.context.scene.objects):
    if obj.type != "MESH" or obj.parent or not len(obj.data.materials):
        continue
    if obj.data.materials[0] in {glass, contact}:
        continue
    if obj.modifiers:
        obj.data = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
        obj.modifiers.clear()
    opaque.append(obj)

all_vertices, all_faces = [], []
for obj in opaque:
    base = len(all_vertices)
    all_vertices.extend(obj.matrix_world @ vertex.co for vertex in obj.data.vertices)
    all_faces.extend(tuple(base + index for index in face.vertices) for face in obj.data.polygons)
occluders = BVHTree.FromPolygons(all_vertices, all_faces, epsilon=.0003)
probe_count = 11
offsets = []
for i in range(probe_count):
    azimuth = i * 2.399963
    rise = sqrt(1 - (i + .5) / probe_count)
    rad = sqrt(1 - rise * rise)
    offsets.append((rad * cos(azimuth), rad * sin(azimuth), rise))

for obj in opaque:
    data = obj.data
    transform = obj.matrix_world
    normal_transform = transform.to_3x3().inverted().transposed()
    is_floor = data.materials[0] in {floor, paving}
    length = .95 if is_floor else .58
    strength = .65 if is_floor else .53
    colors = array("f")
    for vertex in data.vertices:
        normal = (normal_transform @ vertex.normal).normalized()
        if not normal.length_squared:
            normal = Vector((0,0,1))
        tangent = normal.orthogonal().normalized()
        bitangent = normal.cross(tangent)
        origin = (transform @ vertex.co) + normal * .018
        blocked = 0
        for x,y,z in offsets:
            ray = tangent*x + bitangent*y + normal*z
            _,_,_,distance = occluders.ray_cast(origin,ray,length)
            if distance is not None:
                blocked += (1 - distance/length) ** .72
        amount = min(strength, blocked * strength / probe_count)
        colors.extend((1 - amount*.82, 1 - amount, 1 - amount*1.08, 1))
    tint = data.color_attributes.new(name="BakedOcclusion", type="BYTE_COLOR", domain="POINT")
    tint.data.foreach_set("color", colors)
    data.color_attributes.active_color = tint

DEST.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(DEST), export_format="GLB", export_apply=True,
    export_animations=False, export_yup=True,
    export_vertex_color="ACTIVE", export_all_vertex_colors=False,
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=5,
)
print(f"Exported {DEST.name}: {DEST.stat().st_size:,} bytes")
