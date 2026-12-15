"""Build a single animated camera for the approved Phase 4 scene, Blender 5.3."""
import bpy as b, math,sys,os,numpy as np
from math import radians
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.open_mainfile(filepath=os.path.abspath('First-Light.blend'))
s=b.context.scene
s.render.fps=24;s.render.fps_base=1;s.frame_start=1;s.frame_end=528
views=next(c for c in s.collection.children if c.name.startswith('05'))
cam=b.data.objects.new('00   /   Across the Ewenny',b.data.cameras.new('Flight | 36 mm sensor'))
views.objects.link(cam);s.camera=cam
cam.data.clip_start=.055;cam.data.clip_end=500;cam.data.sensor_fit='HORIZONTAL';cam.data.sensor_width=36
# elapsed time, east, north, height, heading from east, pitch, focal length
route=np.array([
 [0, -49.54,45.52,5.40, -66.0,-17.3,36],
 [2.5,-48.61,42.19,5.52,-63.2,-10.3,34],
 [5,-47.78,36.64,6.45,-54.4,4.3,29],
 [7.5,-48.15,29.17,9.28,-41.4,10.35,25.8],
 [10,-49.24,20.56,12.55,-27.7,7.7,25.4],
 [13,-50.65,8.9,15.95,-11.7,3.9,25.7],
 [16,-50.91,-3.8,18.7,4.2,.05,26.1],
 [19,-48.83,-16.5,21.04,20.4,-3.15,26.2],
 [22,-45.63,-26.1,22.23,32.3,-7.65,26.3]],float)
# Clamped-end cubic spline, C2 throughout. Exact derivatives become Bezier handles.
times=route[:,0];values=route[:,1:];dt=np.diff(times)
v=np.diff(values,axis=0)/dt[:,None];N=len(times)
A=np.zeros((N,N));rhs=np.zeros_like(values)
A[0,0]=A[-1,-1]=1
rhs[0]=v[0]*.54;rhs[-1]=v[-1]*.20
for i in range(1,N-1):
 a,d=dt[i-1],dt[i]
 A[i,i-1:i+2]=[d,2*(a+d),a];rhs[i]=3*(d*v[i-1]+a*v[i])
D=np.linalg.solve(A,rhs)
def animate(ob,prop,index,data,speed):
 for t,value in zip(times,data):
  if index==-1:setattr(ob,prop,value)
  else:getattr(ob,prop)[index]=value
  ob.keyframe_insert(data_path=prop,index=index,frame=1+t*24,group='Flight')
 slot=ob.animation_data.action_slot
 fc=ob.animation_data.action.layers[0].strips[0].channelbag(slot).fcurves.find(prop,index=max(0,index))
 for j,p in enumerate(fc.keyframe_points):
  p.interpolation='BEZIER';p.handle_left_type='FREE';p.handle_right_type='FREE'
  p.handle_left=p.co-Vector((8*dt[max(j-1,0)],speed[j]*dt[max(j-1,0)]/3))
  p.handle_right=p.co+Vector((8*dt[min(j,N-2)],speed[j]*dt[min(j,N-2)]/3))
 fc.update()
for i in range(3):animate(cam,'location',i,values[:,i],D[:,i])
animate(cam,'rotation_euler',0,np.radians(90+values[:,4]),np.radians(D[:,4]))
animate(cam,'rotation_euler',2,np.radians(values[:,3]-90),np.radians(D[:,3]))
animate(cam.data,'lens',-1,values[:,5],D[:,5])
for t,label in [(0,'I    Waterline'),(5,'II    The keep'),(10,'III    Above the bank'),(16,'IV    The western wall'),(20,'V    The gate')]:
 s.timeline_markers.new(label,frame=1+24*t)
for screen in b.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.camera=cam;area.spaces.active.region_3d.view_perspective='CAMERA'
s.render.resolution_x=1920;s.render.resolution_y=960;s.render.resolution_percentage=100
s.render.filepath='//master/ewenny-';s.render.image_settings.file_format='PNG';s.render.film_transparent=False
s.cycles.samples=12;s.cycles.use_animated_seed=False;s.render.use_persistent_data=True
s['Scope']='05 | 22-second single shot. Camera 00. Static views 01–08 retained.'
# Sample existing 3D smoke across curved vertical sections angled for the western arc.
# A wider sampling lattice prevents the original sheets from showing edge-on.
for o in next(c for c in s.collection.children if c.name.startswith('33')).objects:
 v=np.array([p.co[:] for p in o.data.vertices]);ox,oy,z=(v[0]+v[1]+v[-4]+v[-3])/4
 height=v[:,2].ptp() if hasattr(v[:,2],'ptp') else np.ptp(v[:,2])
 m=o.data.materials[0]
 vs=[];fs=[]
 for j in range(11):
  for k in range(25):
   h=k/24
   x=ox+.94*h*h*height;y=oy+.42*h*h*height
   offset=(j-5)*.43
   for side in [-1,1]:
    a=side*(.82+h*height*.35)
    vs.append((x+.981*offset+.195*a,y-.195*offset+.981*a,z+h*height))
   if k:
    i=len(vs)-4;fs.append((i,i+1,i+3,i+2))
 me=b.data.meshes.new(o.name+' | west');me.from_pydata(vs,[],fs);me.materials.append(m);me.update();o.data=me
# Raking light across both surviving faces.
sun=next(o for o in s.objects if o.type=='LIGHT')
sun.rotation_euler=Vector((.85,-.53,-.45)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=4.45
s.view_settings.exposure=.17


s.frame_set(1)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Across-the-Ewenny.blend'),compress=True)
if '--' in sys.argv:
 s.render.resolution_x=480;s.render.resolution_y=240;s.cycles.samples=1;s.cycles.max_bounces=1
 for code in sys.argv[sys.argv.index('--')+1:]:
  s.frame_set(int(code));s.render.filepath='//scout/f%03d.png'%int(code);b.ops.render.render(write_still=True)
