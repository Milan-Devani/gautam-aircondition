"""Collect transforms and shader data needed for the architectural detailing pass."""
import bpy,json
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene
s.frame_set(1)
o={}
for ob in s.objects:
    if ob.hide_render or ob.type=='CAMERA':
        continue
    centers=[ob.matrix_world @ Vector(p) for p in ob.bound_box]
    point=lambda v:[round(x,5) for x in v]
    o[ob.name]=[ob.users_collection[0].name,point(ob.matrix_world.translation),point(ob.dimensions),point([min(q[i] for q in centers) for i in range(3)]),point([max(q[i] for q in centers) for i in range(3)]),ob.parent.name if ob.parent else None,ob.active_material.name if ob.active_material else None,ob.type,ob.data.energy if ob.type=="LIGHT" else None]
def shader(mat):
    result={}
    if not mat.use_nodes:return {}
    for node in mat.node_tree.nodes:
        result[node.name]=[
            [i.name,'link:'+i.links[0].from_node.name if i.is_linked else i.default_value if not hasattr(i.default_value,'__iter__') else list(i.default_value)]
            for i in node.inputs if hasattr(i,'default_value') and (i.is_linked or i.name in ['Color','Base Color','Roughness','Metallic','IOR','Strength','Emission Strength','Transmission Weight','Alpha','Color1','Color2','Fac','Scale','Distance'])]
    return result
report=dict(obs=o,mats={mat.name:shader(mat) for mat in bpy.data.materials},world=shader(s.world))
Path(__file__).with_name('inspection.json').write_text(json.dumps(report,default=str,indent=None))
print(len(o), 'objects')
