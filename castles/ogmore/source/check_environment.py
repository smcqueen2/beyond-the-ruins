"""Run with Blender's background interpreter. No scene files are written."""
import bpy as b, numpy as np,os,json,hashlib
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def group(n):return next(c for c in b.context.scene.collection.children if c.name.startswith(n))
def signature(key):
 h=hashlib.sha256()
 for ob in sorted(group(key).objects,key=lambda o:o.name):
  v=np.empty(len(ob.data.vertices)*3,'f');ob.data.vertices.foreach_get('co',v)
  l=np.empty(len(ob.data.loops),'i');ob.data.loops.foreach_get('vertex_index',l)
  for a in [v,l,np.asarray(ob.matrix_world)]:h.update(a.tobytes())
 return h.hexdigest()
original=['01','02','03','06','07','08','10','11','12','13','14','15']
b.ops.wm.open_mainfile(filepath=os.path.abspath('Ogmore-1280.blend'))
base={key:signature(key) for key in original}
b.ops.wm.open_mainfile(filepath=os.path.abspath('Ewenny-1280.blend'))
s=b.context.scene
for key in original:
 assert base[key]==signature(key),key
 print('Geometry and transform match',group(key).name)
assert group('03').hide_render and group('03').hide_viewport
assert group('07').hide_render and group('07').hide_viewport
assert not b.data.libraries
expected=json.load(open('maps.json'))
ims=[im for im in b.data.images if im.source=='FILE']
for im in ims:
 assert im.packed_file and len(im.packed_file.data)>0,im.name
 assert hashlib.md5(im.packed_file.data).hexdigest()==expected['maps/'+os.path.basename(im.filepath)][1],im.name
assert len(ims)==len(expected)
print('Packed maps match download checksums',len(ims))
stones=sorted([o for o in group('20').objects if 'axis_point' in o],key=lambda o:o.name)
centres=json.load(open('Layout.json'))['stones']
assert len(stones)==len(centres)==41
land=group('01').objects[0];river=group('02').objects[0]
def z(ob,p):
 hit,r,_,_=ob.ray_cast((p[0],p[1],55),(0,0,-1))
 assert hit,ob.name
 return r.z
heights=[]
for ob,p in zip(stones,centres):
 assert np.max(abs(np.array(p)-np.array(ob['axis_point'])))<.0001
 assert min(v.co.z for v in ob.data.vertices)<z(land,p)<z(river,p)<z(ob,p)
 heights.append(z(ob,p)-z(river,p))
assert np.isclose(np.linalg.norm(np.subtract(centres[-1],centres[0])),35)
print('Treads, span (m), exposed centre heights (m)',len(stones),35,min(heights),max(heights))
cams=[o for o in s.objects if o.type=='CAMERA']
assert len(cams)==8
deps=b.context.evaluated_depsgraph_get()
for cam in sorted(cams,key=lambda o:o.name):
 ray=cam.matrix_world.to_quaternion()@Vector((0,0,-1))
 hit,r,_,_,o,_=s.ray_cast(deps,cam.location,ray,distance=270)
 assert hit and (r-cam.location).length>3,(cam.name,o)
 print(cam.name, 'centre faces',o.name,'at',round((r-cam.location).length,1),'m')
for i in ['20','21','22','23','24','25']:print(group(i).name,len(group(i).objects))
print('PASS')
