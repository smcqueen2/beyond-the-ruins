"""Small, optional set dressing for the second shot. All props are conjectural."""
from math import sin,cos,pi,tau,sqrt
import random
rng=random.Random(1279)
M=b.data.materials
oak=[M['Oak %d'%i] for i in range(5)]
beam=M['Hewn timber'];iron=M['Iron straps'];stone=[M['Sutton stone %d'%i] for i in range(4)]
pick=rng.choice
vs=[];fs=[];indices=[];mats=[]
def add(points,faces,mat):
 if mat not in mats:mats.append(mat)
 idx=mats.index(mat);n=len(vs)
 vs.extend(points)
 for face in faces:
  fs.append(tuple(n+i for i in face));indices.append(idx)
def finish(name,col=c):
 data=b.data.meshes.new(name);data.from_pydata(vs,[],fs)
 for mat in mats:data.materials.append(mat)
 data.polygons.foreach_set('material_index',indices);data.update()
 obj=b.data.objects.new(name,data);col.objects.link(obj)
 obj.hide_render=True;obj.keyframe_insert('hide_render',frame=528)
 obj.hide_render=False;obj.keyframe_insert('hide_render',frame=529)
 vs.clear();fs.clear();indices.clear();mats.clear()
cube=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
class Local:
 def __init__(self,x,y,a,z=None):
  self.x=x;self.y=y;self.u=cos(a);self.v=sin(a);self.z=z if z!=None else grade(x,y)-.025
 def at(self,x,y,z):return (self.x+x*self.u-y*self.v,self.y+y*self.u+x*self.v,self.z+z)
 def box(self,x,y,z,w,d,h,mat):
  add([self.at(x+i*w*.5,y+j*d*.5,z+k*h) for k in (0,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],cube,mat)
 def rod(self,p,q,r,mat,N=12,r2=None):
  a=Vector(p);d=Vector(q)-a;u=d.orthogonal().normalized();v=d.cross(u).normalized()
  add([self.at(*(point+R*(u*cos(i*tau/N)+v*sin(i*tau/N)))) for point,R in [(a,r),(a+d,r if r2 is None else r2)] for i in range(N)],
   [tuple(reversed(range(N))),tuple(range(N,2*N))]+[(i,(i+1)%N,N+(i+1)%N,N+i) for i in range(N)],mat)
 def barrel(self,x,y,z=0,k=1):
  for i in range(16):
   a=i*tau/16;A=a+tau/16-.009
   add([self.at(x+r*k*cos(ang),y+r*k*sin(ang),z+h*k) for r,h in [(.31,0),(.346,.2),(.362,.47),(.346,.74),(.31,.94)] for ang in (a,A)],[(i,i+1,i+3,i+2) for i in (0,2,4,6)],pick(oak))
  self.rod((x,y,z),(x,y,z+.922*k),.305*k,oak[1],16)
  for h,r in [(.064,.33),(.25,.36),(.644,.36),(.838,.33)]:
   self.rod((x,y,z+h*k),(x,y,z+(h+.047)*k),k*r,iron,16)
# Raised dressed surround on the inner door, projected beyond the batter.
p=Local(-2.36655,6.88875,math.radians(-53),9.05)
for i in range(11):
 p.box((i-5)*.15,.428,0,.148,.12,2.12+.765*sqrt(1-((abs(i-5)+.5)/5.5)**2),pick(oak))
p.box(0,.33,0,1.74,.20,2.12,M['Recess'])
for side in (-1,1):
 for i in range(7):p.box(side*.967,.257,i*2.12/7,.264,.60,.294,pick(stone))
 for h in (.34,1.67):p.box(side*.465,.501,h,.835,.032,.073,iron)
 p.box(side*.114,.52,.87,.062,.07,.19,iron)
for i in range(17):
 a=(i+.016)*pi/17;A=(i+.984)*pi/17
 add([p.at((.84+r)*cos(k),y,2.12+(.78+r)*sin(k)) for y in [.565,-.04] for k,r in [(a,0),(a,.23),(A,.23),(A,0)]],cube,pick(stone))
for i in range(4):p.box(0,.66+i*.34,-.8,2.29,.38,.79-.144*i,pick(stone))
finish('Keep | raised inner threshold and dressed surround')
# Work cart parked to one side of the hall path
p=Local(2.67,16.63,.32)
for y in [-.8,.8]:
 for i in range(12):
  a=tau*i/12;A=tau*(i+1)/12
  u=(.65*cos(a),y,.66+.65*sin(a));v=(.65*cos(A),y,.66+.65*sin(A))
  p.rod((0,y,.66),u,.031,oak[1],7)
  p.rod(u,v,.062,oak[0],8)
  p.rod((.704*cos(a),y,.66+.704*sin(a)),(.704*cos(A),y,.66+.704*sin(A)),.023,iron,8)
 p.rod((0,y-.16,.66),(0,y+.16,.66),.118,beam)
p.rod((0,-1,.66),(0,1,.66),.073,iron)
for j in range(7):p.box(0,(j-3)*.18,.75,2.20,.175,.082,pick(oak))
for y in (-.62,.62):
 for x in (-1,-.16,1):p.box(x,y,.69,.092,.087,.88,beam)
 for z in (.86,1.10,1.34):p.box(0,y,z,2.23,.061,.152,pick(oak))
 p.rod((-.5,y*.80,.72),(3,y*.72,.10),.059,oak[3],8)
for h in [.86,1.10,1.34]:p.box(-1.06,0,h,.082,1.21,.152,pick(oak))
p.barrel(-.55,0,.832,.86);p.barrel(.23,.15,.832,.92)
finish('Hall | handcart and two casks')
for x,y,k in [(14.9,4.60,1),(15.59,4.25,.95),(14.81,3.83,.7),(11.81,10.71,1),(11.25,11.22,.81),(-1.1,19.91,.97),(-.38,20.01,.85),(-.91,19.24,.65),(-3.98,10.87,.91),(-3.30,11.01,.74)]:
 Local(x,y,.12).barrel(0,0,0,k)
finish('Casks at lodging, hall and keep')
# A timber bench and a short stack of split timber
for x,y in [(5.6,21.7),(1.6,20.75)]:
 p=Local(x,y,.21)
 for j in (-1,1):
  p.box(0,.107*j,.44,2.24,.203,.084,pick(oak))
  p.box(j*.79,0,-.09,.128,.34,.54,beam)
for i in range(5):
 for j in range(9-i):
  x=-7.65+.19*j+.095*i
  p=Local(x,16.46,.15)
  p.rod((0,-.50-rng.random()*.13,.09+i*.161),(0,.54,.09+i*.161),rng.uniform(.084,.105),pick(oak),9)
finish('Hall benches and kitchen firewood')

# Lower treads down to the sloped yard in front of the lodging.
p=Local(14.0856,8.2686,math.radians(121),8.76)
for j in range(3,6):p.box(0,.43+j*.37,-2.16,2.02,.40,2.16-.13*j,pick(stone))
finish('Lodging | lower treads')
# A screen of the same broadleaves on the far bank to mask the survey boundary.
trees=list(group('22').objects)
for j in range(25):
 x=-64+rng.uniform(-6,5);y=13+j*1.97
 original=pick(trees)
 t=b.data.objects.new('Far bank | broadleaf',original.data);c.objects.link(t)
 t.location=(x,y,grade(x,y)-.2);t.rotation_euler.z=rng.uniform(0,tau)
 k=rng.uniform(1.12,1.74);t.scale=(k,k,k)
 t.hide_render=True;t.keyframe_insert('hide_render',frame=528)
 t.hide_render=False;t.keyframe_insert('hide_render',frame=529)
