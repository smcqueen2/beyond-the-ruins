"""Extend the Phase 5 flight through the gate and across the courtyard, Blender 5.3."""
import bpy as b, math,sys,os,numpy as np
from math import radians
from mathutils import Vector
os.chdir(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.open_mainfile(filepath=os.path.abspath('Across-the-Ewenny.blend'))
s=b.context.scene
s.render.fps=24;s.render.fps_base=1;s.frame_start=1;s.frame_end=960
views=next(c for c in s.collection.children if c.name.startswith('05'))
cam=b.data.objects.new('09   /   Entering the ward',b.data.cameras.new('Flight | 36 mm sensor'))
views.objects.link(cam);outside=s.camera
cam.data.clip_start=.055;cam.data.clip_end=500;cam.data.sensor_fit='HORIZONTAL';cam.data.sensor_width=36
# Second shot. Elapsed seconds from the cut, XYZ metres, heading and tilt degrees, lens mm.
route=np.array([
 [0,-14.10,-16.63,11.52,40.3,5.4,25.8],
 [2,-9.86,-12.77,10.99,39.5,3.3,23.4],
 [3.5,-5.69,-9.22,10.76,37.5,1.5,20.6],
 [4.5,-2.70,-6.95,10.76,37.2,.3,19.4],
 [5.5,.22,-4.74,10.85,38.7,.5,19.4],
 [7,4.28,-2.64,11.19,48.3,.5,20.2],
 [9,7.81,-1.03,11.49,68.3,.6,20.9],
 [11,9.21,2.32,12.14,95.6,-2.2,20.8],
 [13,9.56,5.31,13.76,120.3,-9.8,19.6],
 [15,10.79,7.41,17.93,146.1,-16.1,18.5],
 [17,15.80,5.62,23.65,163.4,-14.9,17.5],
 [18,18.18,3.7,25.40,167.9,-15.1,16.8]],float)
# Clamped-end cubic spline, C2 throughout. Exact derivatives become Bezier handles.
times=route[:,0];values=route[:,1:];dt=np.diff(times)
v=np.diff(values,axis=0)/dt[:,None];N=len(times)
A=np.zeros((N,N));rhs=np.zeros_like(values)
A[0,0]=A[-1,-1]=1
rhs[0]=v[0]*.80;rhs[-1]=v[-1]*.20
for i in range(1,N-1):
 a,d=dt[i-1],dt[i]
 A[i,i-1:i+2]=[d,2*(a+d),a];rhs[i]=3*(d*v[i-1]+a*v[i])
D=np.linalg.solve(A,rhs)
def animate(ob,prop,index,data,speed):
 for t,value in zip(times,data):
  if index==-1:setattr(ob,prop,value)
  else:getattr(ob,prop)[index]=value
  ob.keyframe_insert(data_path=prop,index=index,frame=529+t*24,group='Flight')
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

for m in s.timeline_markers:
 if m.frame==1:m.camera=outside
for t,label in [(0,'VI    Bridge'),(4.5,'VII    Gate passage'),(7,'VIII    Lodging'),(11,'IX    Hall'),(15,'X    Keep from the ward')]:
 m=s.timeline_markers.new(label,frame=int(529+24*t))
 if t==0:m.camera=cam
s['Scope']='05b | 22 seconds along the river, 18 seconds through the gate and around the inner ward.'
s.render.filepath='//master/ward-'
def group(n):return next(c for c in s.collection.children if c.name.startswith(n))
land=group('01').objects[0]
def grade(x,y):
 hit,pt,*_=land.ray_cast((x,y,50),(0,0,-1))
 return pt.z
# Broad fill on the shaded interior faces. The exterior lighting is preserved.
c=b.data.collections.new('34   Life in the ward | optional')
s.collection.children.link(c)
def bounce(name,pos,aim,energy,diameter):
 light=b.data.lights.new(name,'AREA')
 light.shape='DISK';light.size=diameter;light.color=(1,.806,.627)
 o=b.data.objects.new(name,light);c.objects.link(o)
 o.location=pos;o.rotation_euler=(Vector(aim)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 light.energy=0;light.keyframe_insert('energy',frame=528)
 light.energy=energy;light.keyframe_insert('energy',frame=529)
bounce('Warm sky over the ward',(11,3,21),(0,14,10),2150,15)
exec(compile(open('ward.py',encoding='utf-8-sig').read(),'ward.py','exec'))
s.frame_set(1);s.camera=outside
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Into-the-Ward.blend'),compress=True)
if '--' in sys.argv:
 s.render.resolution_x=448;s.render.resolution_y=224;s.cycles.samples=1;s.cycles.max_bounces=2;s.cycles.use_light_tree=False
 for code in sys.argv[sys.argv.index('--')+1:]:
  s.frame_set(int(code));print('View',code,s.camera.name)
  s.render.filepath='//scout/f%03d.png'%int(code);b.ops.render.render(write_still=True)
