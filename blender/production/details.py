import bpy
s=bpy.context.scene
for o in s.objects:
 if o.type=='LIGHT' and not '.' in o.name:print(o.name,o.data.energy,tuple(o.data.color))
for m in ('StorefrontGlass','Graphite display panels','Hydrophilic fins','Air • feathered cyan'):
 print(m,[(n.type,[(x.name,round(x.default_value,3)) for x in n.inputs if x.type=='VALUE' and not x.is_linked and (x.default_value or x.name in ['Metallic','Roughness'])]) for n in bpy.data.materials[m].node_tree.nodes])
for a in bpy.data.actions:print(a.name,list(a.frame_range))
for f in (1,31,38,42,48,52,55,60,181,197,210,226,241,253,266,285,301):
 s.frame_set(f)
 print(f,round(bpy.data.objects['DoorLeft'].location.x,3),round(bpy.data.objects['Service hinge'].rotation_euler.y,3),round(bpy.data.objects['Discharge pivot'].rotation_euler.y,3),[round(n,3) for n in bpy.data.objects['Air curtain'].scale])
print('world',[(n.name, [i.default_value for i in n.inputs if i.type=='VALUE']) for n in s.world.node_tree.nodes])
