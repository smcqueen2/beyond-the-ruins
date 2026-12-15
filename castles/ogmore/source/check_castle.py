import bpy as b, numpy as np, os,hashlib,math
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def group(key):
 return next(c for c in b.context.scene.collection.children if c.name.startswith(key))
def signature(key):
 h=hashlib.sha256()
 for ob in sorted(group(key).objects,key=lambda x:x.name):
  me=ob.data
  v=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',v)
  l=np.empty(len(me.loops),'i');me.loops.foreach_get('vertex_index',l)
  for a in [v,l,np.asarray(ob.matrix_world)]:h.update(a.tobytes())
 return h.hexdigest()
keys=['01','02','03','07','08']
b.ops.wm.open_mainfile(filepath=os.path.abspath('Ogmore-Focus.blend'))
original={k:signature(k) for k in keys}
b.ops.wm.open_mainfile(filepath=os.path.abspath('Ogmore-1280.blend'))
for k in keys:
 assert original[k]==signature(k),k
 print('Same vertices, mesh loops and transforms:',group(k).name)
assert len(group('03').objects)==41 and group('07').hide_render and group('07').hide_viewport
assert all(group(k).objects for k in ['06','10','11','12','13','14','15'])
s=b.context.scene
assert len([o for o in s.objects if o.type=='CAMERA'])==6
assert not [i for i in b.data.images if i.source=='FILE' and not i.packed_file]
assert not b.data.libraries
assert not any(c.name.startswith('04') for c in s.collection.children)
for ob in s.objects:
 if ob.type!='MESH':continue
 xyz=np.empty(len(ob.data.vertices)*3,'f');ob.data.vertices.foreach_get('co',xyz)
 assert np.all(np.isfinite(xyz)) and len(ob.data.polygons)>0,ob.name
print('Architecture meshes:',sum(len(group(k).objects) for k in ['06','10','11','12','13','14','15']))
print('Total faces:',sum(len(o.data.polygons) for o in s.objects if o.type=='MESH'))
s.frame_set(1);deps=b.context.evaluated_depsgraph_get()
for ob in s.objects:
 if ob.type=='CAMERA':
  d=ob.matrix_world.to_quaternion()@Vector((0,0,-1))
  hit,p,n,i,o,m=s.ray_cast(deps,ob.location,d,distance=200)
  assert hit and (p-ob.location).length>3,ob.name
  print('Camera',ob.name, 'faces',o.name)
u=Vector((math.cos(math.radians(37)),math.sin(math.radians(37)),0));v=Vector((-u.y,u.x,0))
for y in [-.55,0,.55]:
 for z in [9.55,10.5,11.35]:
  hit,p,n,i,o,m=s.ray_cast(deps,Vector((-2.7,-6.95,z))-u*3.6+v*y,u,distance=7.2)
  assert not hit,(o.name,p)
print('Nine clear passage rays through inner gate')
print('PASS')
