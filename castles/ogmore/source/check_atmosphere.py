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
b.ops.wm.open_mainfile(filepath=os.path.abspath('Ewenny-1280.blend'))
base={k:signature(k) for k in keys}
def axes():
 return np.array([list(o['axis_point']) for o in sorted(group('20').objects,key=lambda ob:ob.name) if 'axis_point' in o])
centres=axes()
b.ops.wm.open_mainfile(filepath=os.path.abspath('First-Light.blend'))
s=b.context.scene
for k in keys:assert signature(k)==base[k],k
assert group('07').hide_render and group('03').hide_render
assert len(centres)==41 and np.allclose(axes(),centres)
print('PASS: terrain, stone positions, architecture, base, hidden court')
assert not b.data.libraries
files=[im for im in b.data.images if im.source=='FILE']
assert all(im.packed_file for im in files)
print('Packed images',len(files))
assert s.render.fps==24 and s.frame_end==240 and s.frame_start==1
cams=[o for o in s.objects if o.type=='CAMERA'];assert len(cams)==8
for o in cams:assert not o.animation_data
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
a=signals(1);d=signals(51);e=signals(240)
for k in a:
 assert np.isfinite(e[k]).all()
 delta=np.max(abs(d[k]-a[k]))
 print('Movement',k,round(float(delta),6))
 assert delta>.00001,k
assert np.max(abs(a['Pennon'][:13]-d['Pennon'][:13]))<.0001
for o in list(s.objects)+list(b.data.shape_keys)+list(b.data.node_groups)+[m.node_tree for m in b.data.materials if m.node_tree]:
 if o.animation_data:
  for f in o.animation_data.drivers:assert f.driver.is_valid and f.driver.is_simple_expression,(o.name,f.data_path)
print('PASS: 8 fixed cameras, 240 frames, motion, pinned pennon and simple drivers')
