"""Ogmore, exterior reconstruction c.1280. Blender 5.3, run in background."""
import bpy as b, os,json,random,math,sys
from mathutils import Vector as V
from math import pi,cos,sin,atan2,hypot,ceil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.open_mainfile(filepath=os.path.abspath('Ogmore-Focus.blend'))
s=b.context.scene
P={k:[V(p) for p in v] for k,v in json.load(open('Layout.json')).items()}
def group(code):return next(c for c in s.collection.children if c.name.startswith(code))
for key in ['04','06']:
 c=group(key)
 for ob in list(c.objects):b.data.objects.remove(ob,do_unlink=True)
 b.data.collections.remove(c)
land=group('01').objects[0]
def grade(p):
 hit,v,_,_=land.ray_cast((p[0],p[1],50),(0,0,-1))
 assert hit
 return v.z
random.seed(1280);R=random.uniform;pick=random.choice
def col(name,note):
 global C
 C=b.data.collections.new(name);s.collection.children.link(C);C['Interpretation']=note
M=[]
def mat(name,hexcol,rough=.8,kind='stone'):
 rgb=tuple((int(hexcol[i:i+2],16)/255)**2.2 for i in (0,2,4))
 m=b.data.materials.new(name);M.append(m);m.diffuse_color=(*rgb,1)
 n=m.node_tree.nodes;link=m.node_tree.links.new
 bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=rough
 if kind:
  def node(k,x,y):
   v=n.new('ShaderNode'+k);v.location=(x,y);return v
  geo=node('NewGeometry',-1250,100)
  scale=node('VectorMath',-1050,160);scale.operation='MULTIPLY';scale.inputs[1].default_value=(1,1,1.2) if kind!='wood' else (3,3,.45)
  link(geo.outputs[0],scale.inputs[0])
  noise=node('TexNoise',-840,210);link(scale.outputs[0],noise.inputs[0])
  noise.inputs['Scale'].default_value=2.8 if kind=='stone' else 6
  noise.inputs['Detail'].default_value=6
  ramp=node('ValToRGB',-520,260)
  for e,t,f in zip(ramp.color_ramp.elements,[.20,.8],[.45,1.32]):
   e.position=t;e.color=(*(q*f for q in rgb),1)
  link(noise.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],bs.inputs['Base Color'])
  grain=node('TexNoise',-790,-170);grain.inputs['Scale'].default_value=31;grain.inputs['Detail'].default_value=4
  link(scale.outputs[0],grain.inputs[0]);bump=node('Bump',-350,-150)
  bump.inputs['Strength'].default_value=.46;bump.inputs['Distance'].default_value=.032 if kind=='stone' else .012
  link(grain.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
 return len(M)-1
lime=[mat('Lias limestone %02d'%i,t) for i,t in enumerate('afa795 b4ad9c 9c988d b4a893 b7b0a2 a39e94 918d81 bdb5a1 908d87 a8a08e'.split())]
mortar=mat('Lime mortar','898477')
ash=[mat('Sutton stone %s'%i,t) for i,t in enumerate(['d7c7a8','cdbc9c','c8ba9e','dacdb3'])]
oak=[mat('Oak %s'%i,t,.72,'wood') for i,t in enumerate(['674029','795339','855d3d','593a29','8d6b49'])]
beam=mat('Hewn timber','503221',.74,'wood')
slate=[mat('Roof slate %s'%i,t,.61,'tile') for i,t in enumerate(['515763','4c5158','60636a','424950','575c63','5d5e5e'])]
tile=[mat('Shingles %s'%i,t,.77,'wood') for i,t in enumerate(['72533c','82634b','886e55','785c43'])]
shadow=mat('Recess','191713',.93,None);iron=mat('Iron straps','302c26',.51,None);render=mat('Limewash','d9c6a5')
verts=[];faces=[];ids=[]
def mesh(v,f,m):
 off=len(verts);verts.extend(v)
 faces.extend(tuple(i+off for i in face) for face in f);ids.extend([m]*len(f))
def finish(name):
 if not verts:return
 me=b.data.meshes.new(name);me.from_pydata(verts,[],faces)
 for m in M:me.materials.append(m)
 me.polygons.foreach_set('material_index',ids);me.update()
 ob=b.data.objects.new(name,me);C.objects.link(ob)
 verts.clear();faces.clear();ids.clear()
 return ob
cube=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
class Frame:
 def __init__(self,p,angle):
  self.o=V(p);self.a=angle;self.u=V((cos(angle),sin(angle)));self.v=V((-sin(angle),cos(angle)))
 def xy(self,x,y):return self.o+x*self.u+y*self.v
 def pt(self,x,y,z):return (*self.xy(x,y),z)
 def sub(self,x,y,ang=0):return Frame(self.xy(x,y),self.a+ang)
 def box(self,x,y,z,w,d,h,m,top=1):
  mesh([self.pt(x+i*w*k,y+j*d*k,Z) for Z,k in [(z,1),(z+h,top)] for i,j in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],cube,m)
 def prism(self,poly,y0,y1,m):
  # CCW in the x,z plane
  n=len(poly);mesh([self.pt(x,y,z) for y in [y0,y1] for x,z in poly],[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m)
 def stone(self,l,r,y,z,h,m,dep=.10):
  cut=min(.022,h*.17,(r-l)*.13)
  o=R(.002,.026);t=R(-.008,.008)
  pts=[(l+cut,z),(r-cut,z+t),(r,z+cut+t),(r,z+h-cut),(r-cut,z+h),(l+cut,z+h+t),(l,z+h-cut+t),(l,z+cut)]
  small=[(x+(.009 if x<(l+r)/2 else -.009),Z+(.009 if Z<z+h/2 else -.009)) for x,Z in pts]
  mesh([self.pt(x,Y,Z) for Y,ring in [(y-dep,pts),(y+o-.014,pts),(y+o,small)] for x,Z in ring],[tuple(range(8)),tuple(reversed(range(16,24)))]+[(i,i+8,j+8,j) for a in [0,8] for i,j in [(a+k,a+(k+1)%8) for k in range(8)]],m)
 def rubble(self,l,r,y,z,end,holes=(),palette=lime):
  while z<end-.045:
   h=min(end-z,pick([.18,.21,.25,.27,.31,.34]))
   x=l
   while x<r-.06:
    w=min(r-x,R(.32,.77))
    if r-x-w<.19:w=r-x
    runs=[(x,x+w)]
    for u,Z,W,H in holes:
     if z+h<=Z or z>=Z+H:continue
     a=u-W/2;b=u+W/2
     runs=[(L,U) for p,q in runs for L,U in [(p,min(q,a)),(max(p,b),q)] if U-L>.072]
    for L,U in runs:self.stone(L+.006,U-.006,y,z+.007,h-.015,pick(palette))
    x+=w
   z+=h
 def beam(self,a,b,w,m,d=None):
  a=V(self.pt(*a));b=V(self.pt(*b));k=(b-a).normalized();i=k.cross(V((0,0,1)))
  if i.length<.01:i=V((1,0,0))
  i.normalize();j=k.cross(i)
  mesh([tuple(pt+i*x*w+j*y*(d or w)) for pt in [a,b] for x,y in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],cube,m)
def line(a,b):
 d=b-a;return Frame((a+b)*.5,atan2(d.y,d.x)),d.length
def rect(frame,w,d):return [frame.xy(i*w/2,j*d/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
def sides(poly):
 for i in range(4):yield line(poly[(i+1)%4],poly[i])
def centre(poly):return sum(poly,V((0,0)))/len(poly)
def axis(poly):return Frame(centre(poly),line(poly[0],poly[1])[0].a)
def arch(f,x,z,r,spring,rise,depth=.19,band=.19,door=False,openpass=False):
 # Dressed jambs and individually tapered arch stones
 t=z+spring
 for sign in [-1,1]:
  n=ceil(spring/.34)
  for j in range(n):
   u=x+sign*(r+band/2);f.stone(u-band/2,u+band/2,depth,z+j*spring/n+.006,spring/n-.012,pick(ash),depth+.1)
 n=11 if r<.7 else 17
 for i in range(n):
  a=pi*(i+.014)/n;b=pi*(i+.986)/n
  pts=[(x+(r+v)*cos(k),t+(rise+v)*sin(k)) for v,k in [(0,a),(band,a),(band,b),(0,b)]]
  f.prism(pts,-.12,depth+R(-.01,.012),pick(ash))
 if openpass:return
 f.prism([(x-r,z),(x+r,z)]+[(x+r*cos(i*pi/20),t+rise*sin(i*pi/20)) for i in range(21)],-.08,.012,shadow)
 if door:
  n=12
  for i in range(n):
   k=(i+.5)*2/n-1
   f.box(x+k*r,.04,z,r*2/n-.009,.07,spring+rise*math.sqrt(1-(abs(k)+1/n)**2)-.012,pick(oak))
  for sign in [-1,1]:
   for h in [.33,spring-.27]:f.box(x+sign*r*.55,.089,z+h,.87*r,.031,.075,iron)
   f.box(x+sign*.12,.115,z+.91,.052,.065,.19,iron)
 else:
  f.box(x,.07,z-.14,2*r+band*2+.13,.43,.16,pick(ash))
  if r>.31:
   for dx in [-.55,0,.55]:f.box(x+dx*r,.049,z,.032,.05,spring+rise*math.sqrt(1-dx*dx),iron)
   f.box(x,.05,z+spring*.62,r*2,.04,.04,iron)
def crenels(f,L,z,deep=.58):
 n=max(1,round(L/2.14));step=L/n
 f.box(0,0,z,L+.10,deep,.65,mortar)
 f.rubble(-L/2,L/2,deep/2+.062,z,z+.65)
 f.box(0,0,z+.65,L+.12,deep+.18,.105,pick(ash))
 for i in range(n):
  x=-L/2+(i+.5)*step;w=step*.54
  f.box(x,0,z+.74,w,deep,.82,mortar)
  for j in range(3):
   for k in [-1,1]:f.box(x+k*w*.25,0,z+.75+j*.268,w*.5-.009,deep+.085,.258,pick(lime))
  f.box(x,0,z+1.55,w+.105,deep+.19,.115,pick(ash))
def roof(f,L,D,z,H,palette=slate,over=.32):
 # Ridge along frame x. Overlapping staggered courses on both slopes.
 w=L+2*over;d=D/2+over;pitch=H/(D/2)
 for sign in [-1,1]:
  g=f if sign==1 else f.sub(0,0,pi)
  g.box(0,d-.11,z-over*pitch-.18,w,.17,.19,beam)
  rows=ceil(d/.22);step=d/rows
  for j in range(rows):
   y=d-j*step;u=y-step-.045;x=-w/2
   while x<w/2-.001:
    r=min(w/2,x+(.182 if j%2 and x==-w/2 else R(.305,.405)))
    if w/2-r<.10:r=w/2
    dz=R(-.007,.007)
    mesh([g.pt(X,Y,z+H-Y*pitch+off+dz+(.027 if Y==y else 0)) for off in [-.079,0] for X,Y in [(x,u),(r-.004,u),(r-.004,y),(x,y)]],cube,pick(palette))
    x=r
  for x in [-w/2,w/2]:g.beam((x,0,z+H),(x,d,z-over*pitch),.12,beam,.15)
 for i in range(ceil(w/.58)):
  step=w/ceil(w/.58);f.box(-w/2+(i+.5)*step,0,z+H-.11,step-.01,.245,.21,pick(palette),.87)

col('10   Keep | main tower','Three levels, battered foot, west band and dressed openings. Lost elevations and roof inferred.')
K=axis(P['keep']);H=23.18
K.box(0,0,5,9.6,14.3,H-5,mortar)
K.box(0,0,5.24,11.14,15.84,5.7,pick(lime),.89)
K.box(0,0,10.86,9.97,14.64,.21,pick(ash))
K.box(0,0,18.18,9.97,14.66,.18,pick(ash))
K.box(0,0,H-.24,10.02,14.72,.26,pick(ash))
# Battered ashlar courses share the gradient of the keep plinth.
for i,(g,L) in enumerate(sides(P['keep'])):
 for j in range(19):
  z=5.24+j*.30;k=1-.11*j/19
  width=(11.14 if i%2==0 else 15.84)*k
  y=(15.84 if i%2==0 else 11.14)*k/2-(7.15 if i%2==0 else 4.8)
  u=-width/2
  while u<width/2-.05:
   end=min(u+R(.46,.92),width/2)
   if width/2-end<.17:end=width/2
   g.stone(u+.007,end-.007,y+.054,z+.006,.287,pick([lime[2],lime[4],lime[6],lime[8]]),.137)
   u=end
finish('Keep • shell and batter')
for i,(g,L) in enumerate(sides(P['keep'])):
 holes=[
 [(-1,14.05,.35,1.24),(.85,19.36,.4,1.46)],
 [(-3.8,14.12,.47,1.44),(2.5,14.12,.42,1.44),(-3.3,19.42,.47,1.52),(3.3,19.42,.47,1.52)],
 [(0,13.64,.60,1.8),(-1.4,19.3,.42,1.44),(1.5,19.3,.42,1.44)],
 [(0,14.1,.53,1.3),(-3.4,14.28,.225,1.10),(-3.05,19.34,.38,1.25),(1.9,19.34,.38,1.28)]][i]
 gaps=[(x,z,2*r,h+r) for x,z,r,h in holes]
 if i==1:gaps.append((0,9.05,1.68,3.1))
 g.rubble(-L/2+.36,L/2-.39,.095,10.94,H,gaps)
 for x,z,r,h in holes:
  arch(g,x,z,r,h,r,door=(i==2 and x==0))
  if i==3 and x==0:
   for off in [-.27,.27]:
    for k in range(9):
     a=pi*k/9;b1=pi*(k+1)/9
     g.beam((off+.25*cos(a),.12,z+h-.18+.25*sin(a)),(off+.25*cos(b1),.12,z+h-.18+.25*sin(b1)),.072,ash[1])
   g.box(0,.116,z,.096,.117,h-.10,ash[1])
 if i==1:
  arch(g,0,9.05,.84,2.12,.78,door=True)
  for j in range(2):g.box(0,.35+j*.42,7.47,2.18,.44,1.6-j*.17,pick(ash))
 for sign in [-1,1]:
  for j in range(34):
   w=.47+.215*((j+i)%2);h=(H-10.94)/34
   g.box(sign*(L/2-w/2+.044),.061,10.94+j*h,w+.074,.19,h-.012,pick(ash))
 crenels(g.sub(0,-.18),L,H)
 finish(['South','Courtyard','River','West • paired openings'][i])
roof(K.sub(0,0,pi/2),12.86,8.19,H+.06,1.07,slate,.12)
for x,y in [(-3.71,1.36),(-3.71,-1.45)]:
 K.box(x,y,H,1.15,1.38,2.57,lime[2])
 K.box(x,y,H+2.43,1.37,1.54,.24,ash[0]);K.box(x,y,H+2.68,.74,.94,.025,shadow)
finish('Keep • recessed roof and flues')
# D-shaped turret beside the west face
T=K.sub(-4.77,5.92,pi/2)
T.box(0,.58,5.05,3.14,1.60,18.88,mortar)
def drum(f,r,lo,hi,m,t=1,n=24):
 v=[f.pt(r*k*cos(i*2*pi/n),r*k*sin(i*2*pi/n),z) for z,k in [(lo,1),(hi,t)] for i in range(n)]
 mesh(v,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
D=T.sub(0,1.23)
drum(D,1.56,5.02,23.92,mortar);drum(D,1.94,4.9,10.84,lime[1],.825)
for j in range(46):
 z=10.82+j*.285
 for k in range(16):
  a=(k+.5*(j%2))*pi/8
  f=D.sub(1.576*cos(a),1.576*sin(a),a-pi/2)
  f.box(0,0,z,.625,.113,.273,pick(lime))
for side in [-1,1]:
 T.box(side*1.57,.5,10.84,.18,1.5,13.05,lime[4])
for z in [10.86,18.15,23.76]:drum(D,1.77,z,z+.19,pick(ash))
for j in range(20):
 z=4.94+j*.293
 for k in range(18):
  a=(k+.5*(j%2))*pi/9;rad=1.938-.017*j
  g=D.sub(rad*cos(a),rad*sin(a),a-pi/2)
  g.box(0,0,z,rad*.349,.111,.28,pick([lime[2],lime[4],lime[6],lime[8]]))
for i in range(8):
 a=i*pi/4;g=D.sub(1.31*cos(a),1.31*sin(a),a-pi/2)
 g.box(0,0,23.91,.75,.55,.86,pick(lime));g.box(0,0,24.77,.86,.66,.12,pick(ash))
for z in [11.8,15.45,20.2]:
 g=D.sub(0,1.64)
 g.box(0,0,z,.29,.05,.89,shadow);g.box(0,0,z+.89,.57,.11,.15,ash[1])
arch(D.sub(0,1.99),0,6.89,.47,1.12,.37)
finish('West • stair and garderobe turret')
# Bracketed timber porch running from the north doorway to the walk
A=K.sub(0,7.15)
for j in range(8):A.box(-1.99,.18+j*.175,13.50,5.86,.169,.12,pick(oak))
for x in [-4.61,-3.06,-1.55,.72]:
 A.box(x,.71,13.33,.20,1.80,.175,beam)
 A.beam((x,0,11.91),(x,1.34,13.38),.178,beam)
 A.box(x,1.43,13.56,.128,.13,1.17,beam)
for z in [14.1,14.61]:
 A.box(-1.99,1.43,z,5.81,.11,.103,oak[0]);A.box(.82,.74,z,.11,1.44,.105,oak[0])
finish('North door • bracketed porch')
col('11   Faceted curtain and wall walks','Parapet and southern timber extension follow the architectural account. Merlon spacing inferred.')
for i,(p,q) in enumerate(zip(P['ward'],P['ward'][1:])):
 if i in [10,11]:continue
 g,L=line(p,q)
 low=min(grade(p),grade(q))-1.36
 z=13.64+.007*i
 deep=1.15 if 7<=i<=9 else 1.45
 g.box(0,0,low,L+.44,deep,z-low,mortar)
 g.rubble(-L/2-.16,L/2+.16,deep/2+.073,low+.08,z)
 if i==5:
  u=-L/2+2.57
  arch(g.sub(0,deep/2+.116),u,8.3,.66,1.74,.49,door=True)
  g.box(u,deep/2+.28,8.04,1.8,.72,.28,ash[1])
 if i in [5,6]:
  u=L*.19 if i==5 else -.1*L
  top=11.98 if i==5 else 15.94
  q=g.sub(u,1.52)
  q.box(0,0,4.42,2.41,2.14,top-4.42,mortar)
  for j,(wall,W) in enumerate(sides(rect(q,2.41,2.14))):
   if j==0:continue
   wall.rubble(-W/2,W/2,.075,4.44,top)
   if j==2:
    wall.box(0,.12,top-1.72,.24,.06,.72,shadow)
    wall.box(0,.122,top-.99,.50,.12,.12,pick(ash))
  roof(q,2.50,2.24,top,.75,slate,.12)
 g.sub(0,0,pi).rubble(-L/2-.13,L/2+.13,deep/2+.066,low+.28,z)
 g.box(0,0,z-.16,L+.42,deep+.22,.18,pick(ash))
 crenels(g.sub(0,deep/2-.24),L,z+.02)
 if 7<=i<=9:
  for j in range(5):g.box(0,-deep/2-.09-j*.17,z-.067,L+.12,.165,.09,pick(oak))
  n=ceil(L/1.78)
  for j in range(n):
   x=(j+.5)*L/n-L/2
   g.box(x,-1.03,z-.24,.17,1.26,.19,beam)
   g.beam((x,-.53,z-1.19),(x,-1.41,z-.21),.155,beam)
   g.box(x,-1.43,z,.105,.12,.96,beam)
  g.box(0,-1.43,z+.85,L,.12,.115,oak[0])
 if i==8:
  # Freestanding timber stair against the inner face
  walk=g.sub(0,-1.72)
  start=grade(walk.xy(-3.15,0));rise=(z-start)/19
  for j in range(19):
   u=-3.15+j*.31
   walk.box(u,0,start+rise*(j+1)-.11,.326,1.10,.108,pick(oak))
   if j%3==0:walk.box(u,-.51,start+rise*j-.15,.104,.11,1.34,beam)
  for v in [-.427,.427]:
   walk.beam((-3.35,v,start-.20),(2.7,v,z-.19),.15,beam,.25)
  walk.beam((-3.15,-.51,start+1.11),(2.45,-.51,z+.94),.096,oak[0])
  walk.box(3.15,.30,z-.12,1.19,1.69,.12,oak[2])
  for v in [-.3,.81]:walk.box(3.24,v,start-.65,.155,.16,z-start+.60,beam)
 finish('Curtain   %02d'%i)
# Gate passage runs on the bridge axis. Leave the centre clear.
col('12   Gatehouse and approach','Arched vaulted passage, paired timber leaves, stone bridge abutments. Timber details inferred.')
G=axis(P['gate'])
floor=9.28;spring=11.56;r=1.36;rise=.85
for sign in [-1,1]:
 G.box(0,sign*1.955,7.2,3.50,1.19,5.64,mortar)
 G.sub(0,sign*2.55,0 if sign==1 else pi).rubble(-1.75,1.75,.075,7.4,16.78)
G.box(0,0,12.42,3.50,5.10,4.34,mortar)
G.box(0,0,8.91,3.78,2.72,.37,lime[2])
for j in range(24):
 a=j*pi/24;b1=(j+1)*pi/24
 G.sub(0,0,pi/2).prism([(r*cos(b1),spring+rise*sin(b1)),(r*cos(a),spring+rise*sin(a)),(r*cos(a),12.52),(r*cos(b1),12.52)],-1.75,1.75,pick(lime))
for sign in [-1,1]:
 g=G.sub(sign*1.75,0,-sign*pi/2)
 g.rubble(-2.55,2.55,.082,7.25,16.76,[(0,7.2,2*r,5.25),(0,13.8,.68,1.58)])
 arch(g,0,floor,r,spring-floor,rise,.23,.30,openpass=True)
 arch(g,0,13.8,.34,1.16,.34)
 for k in range(4):
  g.box(sign*2.22,.06,12.7+k*.5,.45,.18,.47,pick(ash))
for g,L in sides(P['gate']):crenels(g.sub(0,-.19),L,16.77)
G.box(0,0,16.77,2.5,4,.08,slate[2])
for side in [-1,1]:
 g=G.sub(-1.26,side*1.25,-side*.12)
 for j in range(9):
  x=(j+.5)*1.31/9
  g.box(x,0,floor+.03,.139,.10,2.19+.79*math.sqrt(1-(1-x/1.35)**2),pick(oak))
 for z in [9.61,10.65,11.31]:g.box(.65,0,z,1.31,.15,.083,iron)
finish('Inner gate • vault, chamber and oak leaves')
B=axis(P['bridge']);length=15.8
def deck(x):return 9.32-.058*max(0,-x-4.25)
for i in range(57):
 x=-7.9+(i+.5)*length/57
 B.box(x,0,deck(x)-.166,length/57-.009,2.88,.166,pick(oak))
for y in [-1.18,-.39,.39,1.18]:
 B.beam((-7.9,y,deck(-7.9)-.31),(-4.25,y,9.01),.26,beam,.35)
 B.box(1.8,y,8.84,12.14,.27,.34,beam)
for sign in [-1,1]:
 for x,L in [(4.32,5.5),(-6.64,2.52)]:
  B.box(x,sign*1.53,4.32,L,.69,5.49,mortar)
  g=B.sub(x,sign*1.53,0 if sign==1 else pi)
  g.rubble(-L/2,L/2,.38,4.58,9.82)
  for k in range(ceil(L/.63)):
   step=L/ceil(L/.63)
   g.box(-L/2+(k+.5)*step,0,9.82,step-.012,.84,.16,pick(ash))
  inner=g.sub(0,0,pi)
  inner.rubble(-L/2,L/2,.38,8.79,9.82)
  for sign2 in [-1,1]:
   g.sub(sign2*L/2,0,-sign2*pi/2).rubble(-.36,.36,.06,4.45,9.82)
 for x in [-5.23,-1.86,1.5]:
  B.box(x,sign*1.14,4.05,.32,.34,4.92,beam)
  B.beam((x,sign*1.14,7.08),(x+1.51,sign*1.14,8.91),.20,beam)
 for x in [-5.35,-3.6,-1.9,-.14,1.54]:
  B.box(x,sign*1.36,10.19,.19,.19,.077,iron)
  B.box(x,sign*1.36,8.82,.15,.16,1.46,pick(oak))
 for z in [9.66,10.15]:B.box(-1.93,sign*1.36,z,7.01,.145,.116,oak[0])
for side in [-1,1]:
 B.box(1.48,side*1.5,9.85,.24,.23,1.29,oak[0])
 B.box(1.48,side*1.5,11.06,.29,.28,.115,iron)
 for k in range(4):
  B.box(-7.85-k*.31,0,6.36,.34,2.79,2.67-k*.164,pick(lime)) if side==1 else None
finish('Bridge • lowered span, planks and foregate')

G.box(.24,3.15,6.2,1.68,1.42,7.49,mortar)
g=G.sub(-.60,3.15,pi/2);g.rubble(-.69,.69,.08,7.0,13.69);crenels(g.sub(0,-.2),1.18,13.69)
finish('Short link between keep and gate')
def house(f,L,D,base,eave,rise,kind,door=0,back=True):
 f.box(0,0,base,L,D,eave-base,mortar)
 for i,(g,w) in enumerate(sides(rect(f,L,D))):
  if i==2 and not back:continue
  openings=[]
  if i==0:
   x=door
   level=grade(g.xy(x,.3))+.10
   arch(g,x,level,.69,1.86,.555,door=True)
   openings.append((x,level,1.39,2.42))
   g.box(x,.29,level-1.35,1.74,.7,1.37,pick(lime))
  if i in [0,2]:
   n=max(2,round(L/3.35))
   for j in range(n):
    x=w*((j+.5)/n-.5)
    if i==0 and abs(x-door)<1.75:continue
    arch(g,x,eave-1.86,.335,1.02,.335)
    openings.append((x,eave-1.86,.68,1.4))
    for side in [-1,1]:
     g.box(x+side*.755,.136,eave-1.86,.34,.071,1.24,pick(oak))
     for z in [.22,1.04]:g.box(x+side*.755,.185,eave-1.86+z,.335,.048,.065,beam)
  g.rubble(-w/2,w/2,.077,base+.02,eave,openings)
  for j in range(ceil((eave-base)/.34)):
   for sign in [-1,1]:g.box(sign*(w/2-.18),.04,base+j*.34,.45 if j%2 else .35,.20,.326,pick(ash))
  g.box(0,0,eave-.115,w+.22,.32,.20,beam)
  if i in [1,3]:
   g.prism([(-w/2,eave),(w/2,eave),(0,eave+rise)],-.21,.058,render)
   for j in range(-2,3):
    x=w*j/6
    g.box(x,.089,eave,.14,.14,rise*(1-2*abs(x)/w),beam)
   for side in [-1,1]:
    g.beam((side*w*.42,.093,eave),(0,.093,eave+rise*.81),.115,beam)
 for sign in [-1,1]:
  for j in range(ceil(L/.71)):
   x=(j+.5)*L/ceil(L/.71)-L/2
   f.box(x,sign*D/2,eave-.29,.125,.63,.17,oak[0])
 finish(kind+' • shell and openings')
 roof(f,L,D,eave,rise,slate if kind=='Hall' else tile)
 finish(kind+' • coursed roof')
col('13   North hall and kitchen','Single-storey hall. Hearth vent and adjoining kitchen form are interpretations.')
# Shift inside curtain by half masonry thickness to avoid overlapping wall-walk.
F=axis(P['hall']).sub(-.27,-.93)
house(F,21.7,7.7,5.96,11.7,2.66,'Hall',-6.57,False)
F.box(0,0,14.22,1.54,1.07,.72,beam)
for j in range(3):F.box(0,0,14.51+j*.148,1.74,1.24,.073,oak[1])
roof(F,1.72,1.34,14.99,.52,slate,.135)
finish('Hall • roof louvre above hearth')
Q=Frame((-10.59,19.63),-.53)
house(Q,5.0,5.6,6.37,11.54,2.34,'Kitchen')
Q.box(1.2,.72,12.36,1.04,1.1,2.75,lime[1]);Q.box(1.2,.72,15.05,1.24,1.27,.22,ash[2]);Q.box(1.2,.72,15.28,.76,.78,.015,shadow)
finish('Kitchen • flue')
col('14   Eastern undercroft','Masonry basement with conjectural timber lodging. Cited storage building, no confirmed upper floor.')
E=axis(P['cellar'])
E.box(0,0,6.5,7.5,9.6,4.05,mortar)
for i,(g,w) in enumerate(sides(P['cellar'])):
 gaps=[]
 if i==3:
  arch(g,0,8.44,.72,1.37,.61,door=True)
  gaps=[(0,8.44,1.46,2)]
  for j in range(3):g.box(0,.43+j*.37,6.65,2.01,.40,2.11-.13*j,pick(ash))
 g.rubble(-w/2,w/2,.079,6.5,10.55,gaps)
 g.box(0,0,10.45,w+.42,.47,.23,beam)
 g.box(0,0,10.66,w+.19,.31,2.53,render)
 n=round(w/1.78)
 for j in range(n+1):
  x=w*(j/n-.5)
  g.box(x,.167,10.55,.20,.245,2.86,pick(oak))
  if j==n:continue
  x1=x+w/n
  if j in [0,n-1]:
   g.beam((x if j==0 else x1,.195,10.72),(x1 if j==0 else x,.195,13.08),.161,beam)
  else:
   u=(x+x1)/2
   g.box(u,.183,11.44,.81,.081,1.09,shadow)
   for k in [-1,0,1]:g.box(u+.41*k,.23,11.37,.085,.136,1.25,beam)
   for z in [11.37,12.54]:g.box(u,.216,z,1,.18,.105,oak[2])
 for z in [10.74,13.09]:g.box(0,.17,z,w+.37,.26,.185,beam)
 if i in [0,2]:
  g.prism([(-w/2,13.21),(w/2,13.21),(0,16.24)],-.21,.128,render)
  for k in range(-3,4):g.box(k*.92,.19,13.16,.136,.14,3.12-.75*abs(k),beam)
finish('Undercroft • oak frame and lime infill')
roof(E.sub(0,0,pi/2),9.72,7.76,13.28,3.05,tile)
finish('Lodging • split shingles')
col('06   Earlier masonry | optional','Provisional earlier building in place of later courthouse. Size, survival and roof uncertain.')
house(axis(P['precursor']),8,5,6,10.65,2.03,'Bailey house')
col('15   Outer ward | optional timber perimeter','Alignment and gate are schematic. Removable independently.')
for idx,(p,q) in enumerate(zip(P['outer'],P['outer'][1:])):
 g,L=line(p,q);n=ceil(L/.274)
 for j in range(n):
  x=-L/2+(j+.5)*L/n
  if idx==5 and abs(x)<2.1:continue
  z=grade(g.xy(x,0));height=R(2.31,2.54)
  f=g.sub(x,R(-.03,.03),R(-.11,.11))
  w=L/n-.009
  f.box(0,0,z-.68,w,.254,height+.68,pick(oak))
  f.box(0,0,z+height,w,.254,.21,pick(oak),.33)
  if j%5==0:
   g.box(x,.18,z-.51,.28,.27,2.99,beam)
  for h in [.74,1.99]:
   g.beam((x-L/n*.51,.18,grade(g.xy(x-L/n*.51,0))+h),(x+L/n*.51,.18,grade(g.xy(x+L/n*.51,0))+h),.11,beam)
 if idx==5:
  for side in [-1,1]:
   x=side*2.10;z=grade(g.xy(x,0))
   g.box(x,0,z-.66,.38,.48,4.5,beam)
  g.box(0,0,11.49,4.9,.47,.37,beam)
  for side in [-1,1]:
   g.beam((side*2.1,0,10.53),(side*1.18,0,11.62),.21,oak[0])
   g.box(side*2.10,0,11.89,.45,.58,.16,oak[1])
   g.box(side*2.10,0,11.39,.41,.52,.15,iron)
finish('Timber enclosure • south-west opening and river approach')
# New review cameras, with the approved footprint and terrain untouched.
for ob in list(group('05').objects):
 if ob.type=='CAMERA':b.data.objects.remove(ob,do_unlink=True)
def camera(name,pos,target,lens):
 d=b.data.cameras.new(name);cam=b.data.objects.new(name,d);group('05').objects.link(cam)
 cam.location=pos;cam.rotation_euler=(V(target)-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=lens
 return cam
cams={
 'Approach':camera('01  /  Bailey and keep',(-48,-28,21.7),(-5,1,14.35),39),
 'Crossing':camera('02  /  From the stones',(-68,57,13),(-11,6,11.3),30),
 'Ward':camera('03  /  Interior of the ward',(29,-32,36),(2,10,12.1),36),
 'Bridge':camera('04  /  Bridge and entrance',(-27,-25,11),(-5,-4,15.25),30),
 'Hall':camera('06  /  North hall and domestic range',(6.7,-4,15.8),(2,21,11.35),27),
 'Overview':camera('05  /  Both wards',(-11,90,155),(-11,2,7),41)}
cams['Overview'].data.type='ORTHO';cams['Overview'].data.ortho_scale=133
s.camera=cams['Approach']
sun=next(o for o in group('05').objects if o.type=='LIGHT')
sun.rotation_euler=V((.91,.29,-.86)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=3.7;sun.data.angle=.074
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.55,.72,.93,1)
s.render.resolution_x=1440;s.render.resolution_y=954
s.render.resolution_percentage=100
s.cycles.samples=6;s.cycles.max_bounces=2;s.cycles.use_denoising=True
s['Scope']='02 | Ogmore c.1280. Exterior study, court building excluded. See collection notes.'
s.render.filepath='//Approach.png'
for screen in b.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':area.spaces.active.camera=s.camera
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Ogmore-1280.blend'),compress=True)
if '--' in sys.argv:
 s.render.resolution_percentage=45;s.cycles.samples=3
 for key in sys.argv[sys.argv.index('--')+1:]:
  s.camera=cams[key];s.render.filepath='//test-'+key+'.png';b.ops.render.render(write_still=True)
