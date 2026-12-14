import bpy,json,collections,pathlib
s=bpy.context.scene
def xyz(v):return [round(e,4) for e in v]
data={}
s.frame_set(1)
for o in s.objects:
 c=o.users_collection[0].name
 data.setdefault(c,[]).append([o.name,xyz(o.matrix_world.translation),xyz(o.dimensions),xyz(o.matrix_world.to_euler()),o.active_material.name if o.active_material else "",o.parent.name if o.parent else "",o.type,o.hide_render, o.data.body if o.type=='FONT' else ''])
def camera(o):return [xyz(o.matrix_world.translation),xyz(o.matrix_world.to_quaternion() @ __import__('mathutils').Vector((0,0,-1))),round(o.data.lens,3),round(o.data.shift_y,4)]
p={}
for f in range(1,302):
 s.frame_set(f)
 p[str(f)]=camera(s.camera)
for o in s.objects:
 if o.type=='CAMERA':p[o.name]=camera(o)
with open('work/production/objects.json','w',encoding='utf8') as out:json.dump(dict(groups=data,cameras=p,materials=[m.name for m in bpy.data.materials]),out)
print('Missing', [f for f in bpy.utils.blend_paths(absolute=True) if f and not pathlib.Path(f).exists()])
print('survey',[(n,len(v)) for n,v in data.items()])
