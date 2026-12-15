"""Check unmodified site, packed dependencies and simple driver evaluation on reopen."""
import bpy as b,numpy as np,hashlib,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def group(n):return next(c for c in b.context.scene.collection.children if c.name.startswith(n))
def signature(code):
 h=hashlib.sha256()
 for o in sorted(group(code).objects,key=lambda ob:ob.name):
  data=o.data
  f=np.empty(len(data.loops),'i');data.loops.foreach_get('vertex_index',f)
  v=np.empty(len(data.vertices)*3,'f');data.vertices.foreach_get('co',v)
  for a in (f,v,np.asarray(o.matrix_world)):h.update(a.tobytes())
 return h.hexdigest()
keys='01 03 06 07 08 10 11 12 13 14 15'.split()
b.ops.wm.open_mainfile(filepath=os.path.abspath('Across-the-Ewenny.blend'))
base={k:signature(k) for k in keys}
def axes():
 return np.array([list(o['axis_point']) for o in sorted(group('20').objects,key=lambda ob:ob.name) if 'axis_point' in o])
centres=axes()
def static_views():
 return {o.name:(tuple(o.location),tuple(o.rotation_euler),o.data.lens) for o in b.context.scene.objects if o.type=='CAMERA' and not o.animation_data}
views=static_views()
assert len(views)==8
b.ops.wm.open_mainfile(filepath=os.path.abspath('Into-the-Ward.blend'))
s=b.context.scene
for k in keys:assert signature(k)==base[k],k
assert group('07').hide_render and group('03').hide_render
assert len(centres)==41 and np.allclose(axes(),centres)
print('PASS: terrain, stone positions, architecture, base, hidden court')
assert not b.data.libraries
files=[im for im in b.data.images if im.source=='FILE']
assert all(im.packed_file for im in files)
print('Packed images',len(files))
assert s.render.fps==24 and s.frame_end==960 and s.frame_start==1
cams=[o for o in s.objects if o.type=='CAMERA'];assert len(cams)==10
assert static_views()==views
cam=s.camera
assert cam.name.startswith('00') and s.render.fps_base==1 and s.render.engine=='CYCLES'
assert (s.render.resolution_x,s.render.resolution_y)==(1920,960)
assert sorted(m.frame for m in s.timeline_markers)==[1,121,241,385,481,529,637,697,793,889]
def curves(obj):
 a=obj.animation_data
 return a.action.layers[0].strips[0].channelbag(a.action_slot).fcurves
cs=curves(cam)
def track(fc):
 assert len(fc.keyframe_points)==9 and all(k.interpolation=='BEZIER' for k in fc.keyframe_points)
 return np.array([fc.evaluate(f) for f in range(1,529)])
xyz=np.column_stack([track(cs.find('location',index=i)) for i in range(3)])
angles=np.degrees(np.column_stack([track(cs.find('rotation_euler',index=i)) for i in [0,2]]))
lenses=track(curves(cam.data).find('lens'))
ds=np.linalg.norm(np.diff(xyz,axis=0),axis=1)
def limits(what,x):print(what,'min %.4f   max %.4f'%(x.min(),x.max()))
print('Camera travel %.2f m'%ds.sum())
limits('Speed m/s',24*ds)
limits('Angular step in degrees',np.linalg.norm(np.diff(angles,axis=0),axis=1))
limits('Focal length mm',lenses)
limits('Height above datum m',xyz[:,2])
assert ds.min()>.001 and ds.max()<.25
assert np.abs(np.diff(angles,axis=0)).max()<.45
assert np.abs(np.diff(lenses)).max()<.15
assert np.diff(xyz[:,2]).min()>-.005
assert abs(cam.rotation_euler.y)<1.e-6
for i in [0,60,120,180,240,312,384,456,480,527]:
 s.frame_set(i+1)
 assert np.allclose(xyz[i],tuple(cam.location))
 assert abs(lenses[i]-cam.data.lens)<.001
print('PASS: continuous flight, 528 frames, eight retained fixed views, five markers, no roll')


print('Original camera and new camera are bound to separate markers')
from mathutils import Vector
from mathutils.bvhtree import BVHTree
s.frame_set(528)
assert s.camera.name.startswith('00')
assert all(o.hide_render for o in group('34').objects if o.type=='MESH')
s.frame_set(529)
assert s.camera.name.startswith('09')
assert all(not o.hide_render for o in group('34').objects if o.type=='MESH')
cam=s.camera
cs=curves(cam)
def track(fc):
 assert len(fc.keyframe_points)==12 and all(k.interpolation=='BEZIER' for k in fc.keyframe_points)
 return np.array([fc.evaluate(f) for f in range(529,961)])
xyz=np.column_stack([track(cs.find('location',index=i)) for i in range(3)])
angles=np.degrees(np.column_stack([track(cs.find('rotation_euler',index=i)) for i in [0,2]]))
lenses=track(curves(cam.data).find('lens'))
ds=np.linalg.norm(np.diff(xyz,axis=0),axis=1)
def limits(what,x):print(what,'min %.4f   max %.4f'%(x.min(),x.max()))
print('Camera travel %.2f m'%ds.sum())
limits('Speed m/s',24*ds)
limits('Angular step in degrees',np.linalg.norm(np.diff(angles,axis=0),axis=1))
limits('Focal length mm',lenses)
limits('Height above datum m',xyz[:,2])
assert ds.min()>.001 and ds.max()<.25
assert np.abs(np.diff(angles,axis=0)).max()<.75
assert np.abs(np.diff(lenses)).max()<.15

assert abs(cam.rotation_euler.y)<1e-6
for i in [0,60,108,144,230,312,384,431]:
 s.frame_set(i+529)
 assert s.camera==cam and np.allclose(xyz[i],tuple(cam.location))
 assert abs(lenses[i]-cam.data.lens)<.001
# Sweep all 432 samples against the gate, terrain and architectural meshes.
g=b.context.evaluated_depsgraph_get()
best=np.full(432,1e3)
for k in '01 06 10 11 12 13 14 15 34'.split():
 for o in group(k).objects:
  if o.type!='MESH' or o.hide_render or o.name.startswith('Far bank'):continue
  inv=o.matrix_world.inverted()
  tree=BVHTree.FromObject(o,g)
  for idx,p in enumerate(xyz):
   loc,n,face,dist=tree.find_nearest(inv@Vector(p))
   if loc is not None:best[idx]=min(best[idx],(o.matrix_world@loc-Vector(p)).length)
print('Minimum camera clearance from architecture, terrain and props %.3f m at frame %d'%(best.min(),529+best.argmin()))
print('Gate centre at 26.5 seconds',xyz[108])
assert np.linalg.norm(xyz[108]-[-2.7,-6.95,10.76])<.001
assert best.min()>.48
print('PASS: safe passage through the gate and around the ward')
def moved(ob,g):
 co=ob.evaluated_get(g).data.vertices
 a=np.empty(len(co)*3,'f');co.foreach_get('co',a)
 return a.reshape(-1,3)
def signals(fr):
 s.frame_set(fr)
 g=b.context.evaluated_depsgraph_get()
 out={}
 for key,ob in [('River',group('02').objects[0]),('Pennon',next(o for o in group('30').objects if 'Madder' in o.name)),('Reeds',next(o for o in group('24').objects if 'sedges' in o.name)),('Grass',next(o for o in group('24').objects if 'Grass' in o.name))]:
  out[key]=moved(ob,g)
 for key in ['22','23','25']:out[key]=np.array([tuple(ob.rotation_euler) for ob in group(key).objects])
 for key,n in [('Current',group('02').objects[0].data.materials[0].node_tree),('Haze',b.data.node_groups['Ewenny | height and distance mist']),('Smoke',group('33').objects[0].data.materials[0].node_tree)]:
  out[key]=np.array([tuple(node.inputs[1].default_value) for node in n.nodes if node.type=='VECT_MATH' and node.operation=='ADD' and not node.inputs[1].is_linked])
 return out
a=signals(1);d=signals(637);e=signals(960)
for k in a:
 assert np.isfinite(e[k]).all()
 delta=np.max(abs(e[k]-d[k]))
 print('Movement',k,round(float(delta),6))
 assert delta>.00001,k
assert np.max(abs(a['Pennon'][:13]-d['Pennon'][:13]))<.0001
for o in list(s.objects)+list(b.data.shape_keys)+list(b.data.node_groups)+[m.node_tree for m in b.data.materials if m.node_tree]:
 if o.animation_data:
  for f in o.animation_data.drivers:assert f.driver.is_valid and f.driver.is_simple_expression,(o.name,f.data_path)
print('PASS: movement after frame 637, pinned pennon and simple drivers')
