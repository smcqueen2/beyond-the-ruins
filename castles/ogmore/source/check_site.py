import bpy as b, json,os,numpy as np
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
s=b.context.scene
def group(code):return next(c for c in s.collection.children if c.name.startswith(code)).objects
terrain=group('01')[0];river=group('02')[0];stones=sorted(group('03'),key=lambda o:o.name)
assert len(stones)==41 and len(terrain.data.vertices)==141**2
assert len([x for x in group('05') if x.type=='CAMERA'])==3
p=np.array([np.mean([v.co[:] for v in ob.data.vertices],axis=0) for ob in stones])
assert np.max(abs(p[:,:2]-np.array(json.load(open('Layout.json'))['stones'])))<.001
dist=np.linalg.norm(p[-1]-p[0])
assert abs(dist-35)<.001
def height(ob,pt):
 hit,r,_,_=ob.ray_cast(Vector((float(pt[0]),float(pt[1]),150)),Vector((0,0,-1)))
 return r.z if hit else -999
for ob,pt in zip(stones,p):
 ground,level=height(terrain,pt),height(river,pt)
 assert ground<level<height(ob,pt) and abs(level-4.38)<.01 and min(v.co.z for v in ob.data.vertices)<ground,(pt,ground,level)
print('Crossing passed',len(p),dist,p.mean(axis=0)[:2]+[288186,176960])
for tip,step in [(p[0],p[0]-p[1]),(p[-1],p[-1]-p[-2])]:
 print('Landing (metres to dry surface from centre of end marker)',next(j for j in np.arange(0,6,.1) if height(terrain,tip+j*step/.875)>=height(river,tip+j*step/.875)))
for o in group('04'):
 if o.name=='Bridge':continue
 assert all(height(terrain,v.co)>v.co.z for v in list(o.data.vertices)[:4]),o.name
print('No disconnected building corners')
print('Terrain faces',len(terrain.data.polygons),'water faces',len(river.data.polygons))
assert np.allclose(terrain.dimensions[:2],[140,140])
assert group('07')[0].users_collection[0].hide_render
assert all(height(terrain,v.co)>v.co.z for v in list(group('06')[0].data.vertices)[:4])
for o in (river,terrain):
 assert all(-81.5<=v.co.x<=58.5 and -60.5<=v.co.y<=79.5 for v in o.data.vertices)
print('140 m extent, earlier structure contact, hidden courthouse verified')
print('PASS')
