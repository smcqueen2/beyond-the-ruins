"""Phase 4. Open the standalone Phase 3 model and add wind, water and atmospheric effects."""
import bpy as b, numpy as np, os,sys,math
from mathutils import Vector as V
from math import sin,cos,pi
os.chdir(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.open_mainfile(filepath=os.path.abspath('Ewenny-1280.blend'))
s=b.context.scene
s.render.fps=24;s.frame_start=1;s.frame_end=240;s.frame_set(1)
def group(n):return next(c for c in s.collection.children if c.name.startswith(n))
def collection(name):
 c=b.data.collections.new(name);s.collection.children.link(c);return c
def mesh(c,name,vs,fs):
 m=b.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update()
 o=b.data.objects.new(name,m);c.objects.link(o);return o
def driver(owner,path,expr,index=None):
 d=owner.driver_add(path) if index is None else owner.driver_add(path,index)
 d.driver.expression=expr
def coords(ob):
 a=np.empty(len(ob.data.vertices)*3,'f');ob.data.vertices.foreach_get('co',a)
 return a.reshape(-1,3)
def shape(ob,key,delta,expr):
 if not ob.data.shape_keys:ob.shape_key_add(name='Rest',from_mix=False)
 sk=ob.shape_key_add(name=key,from_mix=False)
 sk.slider_min=-1;sk.slider_max=1
 sk.data.foreach_set('co',(coords(ob)+delta).astype('f').ravel())
 driver(sk,'value',expr)
def wave(ob,phase,speed,vec,name):
 for j,f in enumerate([np.sin,np.cos]):
  shape(ob,name+str(j),vec*f(phase)[:,None],('cos' if j==0 else 'sin')+'((frame-1)*%.9f)'%(speed/24))
# Camera, diffuse and reflection lighting kept separate for low-noise rendering.
def node(t,x,y):
 n=nt.nodes.new(('Node' if t in ('GroupInput','GroupOutput') else 'ShaderNode')+t);n.location=(x,y);return n
def link(a,d):
 if hasattr(a,'node'):nt.links.new(a,d)
 else:d.default_value=a
def mathop(k,a,d,x=0,y=0,clip=False):
 n=node('Math',x,y);n.operation=k;n.use_clamp=clip
 link(a,n.inputs[0]);link(d,n.inputs[1]);return n.outputs[0]
def vec(k,a,d,x,y):
 n=node('VectorMath',x,y);n.operation=k;link(a,n.inputs[0]);link(d,n.inputs[1]);return n.outputs[0]
def drift(v,vel,x,y):
 n=node('VectorMath',x,y);n.operation='ADD';link(v,n.inputs[0]);n.inputs[1].default_value=(0,0,0)
 for j,k in enumerate(vel):
  if k:driver(n.inputs[1],'default_value','(frame-1)*%.10f'%(-k/24),j)
 return n.outputs[0]
def noise(p,scale,detail,x,y):
 n=node('TexNoise',x,y);link(p,n.inputs[0]);n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;return n.outputs[0]
nt=s.world.node_tree
env=next(n for n in nt.nodes if n.type=='TEX_ENVIRONMENT')
old=env.image
env.image=b.data.images.load(os.path.abspath('sky.hdr'));env.image.pack()
if old.users==0:b.data.images.remove(old)
ref=next(n for n in nt.nodes if n.type=='MIX_RGB')
ref.inputs[1].default_value=(.42,.49,.65,1)
bg=next(n for n in nt.nodes if n.type=='BACKGROUND');bg.inputs[1].default_value=.77
rotate=node('VectorRotate',-920,90);rotate.rotation_type='Z_AXIS';rotate.inputs['Angle'].default_value=-.41
link(node('TexCoord',-1220,80).outputs['Generated'],rotate.inputs[0]);link(rotate.outputs[0],env.inputs[0])
link(vec('MULTIPLY',env.outputs[0],(.36,.31,.31),-403,355),ref.inputs[2])
sun=next(o for o in s.objects if o.type=='LIGHT');sun.name='Light • low sun over the meadow'
sun.rotation_euler=V((.52,-.81,-.355)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=5.1;sun.data.color=(1,.56,.263);sun.data.angle=.079
s.view_settings.exposure=.09
# Animate normals downstream and a crossing wind ripple field, all in metres per second.
water=group('02').objects[0];nt=water.data.materials[0].node_tree
geo=next(n for n in nt.nodes if n.type=='NEW_GEOMETRY').outputs['Position']
for i,n in enumerate(list(nt.nodes)):
 if n.type=='VECT_MATH' and n.operation=='MULTIPLY':
  v=(-.47,-.35,0) if n.inputs[1].default_value[0]>.4 else (-.62,-.18,0)
  link(drift(geo,v,-1930,420-i*190),n.inputs[0])
# Subcentimetre heave. The river margins and the base mesh stay in place.
x,y,z=coords(water).T
scale=np.clip((z-4.27)*9,0,1)
for j,(a,d,f,A) in enumerate([(1.23,-1.1,2.61,.009),(.55,2.2,3.5,.006)]):
 wave(water,a*x+d*y+.12*np.sin(x*.35),f,np.column_stack([x*0,x*0,A*scale]),'Water swell %d.'%j)
glints=next(o for o in group('20').objects if 'glints' in o.name)
x,y,z=coords(glints).T
wave(glints,x*2.8+y*1.33,4.03,np.column_stack((.05+0*x,.024+x*0,x*0+.008)),'Ripples at treads ')
# Linked tree data stays instanced. Vary tilt by root position. Animate actual reed and grass blades.
for key,amp in [('22',.009),('23',.031),('25',.11)]:
 for ob in group(key).objects:
  x,y,z=ob.location;phase=(.22*x-.16*y)%6.283
  a=ob.rotation_euler.z
  for axis,k in enumerate([sin(a-.43),cos(a-.43)]):
   driver(ob,'rotation_euler','%.6f*(sin((frame-1)*.082+%.5f)+.36*sin((frame-1)*.175+%.5f))'%(amp*k,phase,phase*1.8),axis)
seen=set()
for key in ['24']:
 for ob in group(key).objects:
  x,y,z=coords(ob).T
  if key=='24':
   h=np.maximum(0,z-z.reshape(-1,5)[:,0].repeat(5))
   weight=h**1.38*(.215 if 'sedges' in ob.name else .25)
   phase=x*.92-y*.46+1.1*np.sin(x*.41+y*.71)
   freq=3.13
  else:
   phase=x*.67-y*.31+len(seen)*1.15+z*.34
   freq=1.42+.11*(len(seen)%5) if key=='22' else 2.83
   weight=np.maximum(0,z)**1.51*{'22':.007,'23':.061,'25':.18}[key]
  wave(ob,phase,freq,np.column_stack([weight*.88,weight*.44,-.15*weight]),'Breeze • ')
  if key in ['22','24'] and 'Grass blades' not in ob.name:
   wave(ob,phase*1.86,5.08,np.column_stack([weight*.16,-weight*.24,-weight*.098]),'Gust • ')
print('Water and breeze ready',flush=True)
# Plain madder pennon. A travelling fold, with slack under gravity and an anchored hoist.
flags=collection('30   Pennon   /   interpretation')
def make_mat(name,rgb,rough=.78):
 mat=b.data.materials.new(name);mat.diffuse_color=(*rgb,1);bs=mat.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=rough;return mat
oak=make_mat('Pennon • ash',(.126,.065,.028));red=make_mat('Pennon • madder',(.40,.025,.012));gold=make_mat('Hem • ochre',(.83,.38,.052))
def cylinder(name,p,r,z,mat):
 vs=[(p[0]+r*cos(i*pi/8),p[1]+r*sin(i*pi/8),p[2]+h) for h in [0,z] for i in range(16)]
 fs=[(i,(i+1)%16,16+(i+1)%16,16+i) for i in range(16)]+[tuple(reversed(range(16))),tuple(range(16,32))]
 ob=mesh(flags,name,vs,fs);ob.data.materials.append(mat)
anchor=V((-6.2,4,23.15))+V((.7986,.6018,0))*3.62+V((-.6018,.7986,0))*5.88
cylinder('Roof staff',anchor,.073,6.14,oak);cylinder('Finial',anchor+V((0,0,6.06)),.111,.21,gold)
N=54;W=12
vs=[];fs=[];u=V((.913,.408,0));across=V((-.408,.913,0))
for i in range(N+1):
 t=i/N
 for j in range(W+1):
  vs.append(tuple(anchor+u*(.052+t*4.1)+V((0,0,5.98-1.63*(1-.945*t)*j/W-.67*t-.25*t*t))))
  if i and j:
   l=i*(W+1)+j;fs.append((l-W-2,l-1,l,l-W-1))
flag=mesh(flags,'Madder pennon | no arms attributed',vs,fs)
flag.data.materials.append(red);flag.data.materials.append(gold)
for p in flag.data.polygons:
 p.use_smooth=True;p.material_index=int(p.index//W in [2,3])
t=np.repeat(np.linspace(0,1,N+1),W+1);v=np.tile(np.linspace(0,1,W+1),N+1)
wave(flag,-8.8*t+.72*v,6.87,t[:,None]**.76*np.array([*across])*.52,'Cloth wave • ')
wave(flag,-15.7*t-1.1*v,10.83,t[:,None]*np.array([-.043,.128,.165]),'Trailing fold • ')
wave(flag,-4.6*t+.21*v,3.72,t[:,None]*np.array([-.095,.081,.29]),'Lift • ')

# Local absorption and emission volumes approximate backlit moisture without a domain cache.
air=collection('31   Afon Ewenny | ground mist')
smoke=collection('32   Flues | drifting smoke')
def box(c,name,p,d):
 v=[(p[0]+a*d[0],p[1]+e*d[1],p[2]+h*d[2]) for h in [0,1] for a,e in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 o=mesh(c,name,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
 o.display_type='WIRE';o.visible_shadow=False;o.visible_diffuse=False;o.visible_transmission=False;o.visible_glossy=False
 return o
def begin(o):
 global nt
 m=b.data.materials.new(o.name);o.data.materials.append(m);nt=m.node_tree;nt.nodes.clear()
 return node('NewGeometry',-2050,0).outputs['Position']
def volume(density,col):
 a=node('VolumeAbsorption',500,370);a.inputs['Color'].default_value=(0,0,0,1)
 link(density,a.inputs['Density'])
 e=node('Emission',510,159);e.inputs[0].default_value=(*col,1);link(density,e.inputs[1])
 add=node('AddShader',745,300);link(a.outputs[0],add.inputs[0]);link(e.outputs[0],add.inputs[1])
 link(add.outputs[0],node('OutputMaterial',980,300).inputs['Volume'])
def xyz(p,x,y):
 n=node('SeparateXYZ',x,y);link(p,n.inputs[0]);return n.outputs
fog=box(air,'Low bank • patchy morning mist',(-11,10,3.81),(70,69,5.25))
p=begin(fog)
z=xyz(p,-1550,370)[2]
q=drift(p,(.59,.25,.018),-1770,50)
r=vec('MULTIPLY',q,(.83,1.14,3.2),-1500,0)
f=noise(r,.107,3,-1240,-85)
h=mathop('SUBTRACT',7.80,z,-1040,390)
layer=mathop('MULTIPLY',h,.327,-760,380,True)
cloud=mathop('MULTIPLY',mathop('SUBTRACT',f,.31,-900,-135),3.61,-620,-110,True)
density=mathop('MULTIPLY',mathop('MULTIPLY',layer,cloud,-340,160),.0054,-60,290)
volume(density,(.83,.725,.60))
def plume(name,source,L):
 cx,cy,z=source
 ob=box(smoke,name,(cx+.42*L,cy+.18*L,z-.04),(1.20*L,.72*L,L))
 p=begin(ob);v=vec('SUBTRACT',p,source,-1840,200)
 x,y,h=xyz(v,-1640,520)
 u=mathop('MULTIPLY',h,1/L,-1400,590,True)
 bend=mathop('MULTIPLY',u,h,-1200,595)
 qs=drift(v,(.92,.43,1.39),-1580,-240)
 curl=noise(qs,.61,3,-1310,-265)
 d=mathop('SUBTRACT',curl,.5,-1040,-290)
 spread=mathop('ADD',mathop('MULTIPLY',h,.243,-1200,900),.39,-1010,926)
 swirl=mathop('MULTIPLY',mathop('MULTIPLY',d,spread,-810,-165),1.87,-612,-162)
 A=mathop('SUBTRACT',x,mathop('MULTIPLY',bend,.94,-997,661),-768,659)
 B=mathop('SUBTRACT',y,mathop('MULTIPLY',bend,.42,-990,418),-770,421)
 a=mathop('ADD',A,swirl,-513,623);e=mathop('SUBTRACT',B,swirl,-510,416)
 r=mathop('DIVIDE',mathop('SQRT',mathop('ADD',mathop('MULTIPLY',a,a,-295,711),mathop('MULTIPLY',e,e,-295,440),-94,561),0,105,613),spread,287,700,True)
 alpha=mathop('MULTIPLY',mathop('SUBTRACT',1,r,317,480),mathop('SUBTRACT',1,u,-384,111),-110,142)
 volume(mathop('MULTIPLY',mathop('MULTIPLY',alpha,curl,105,73),.97,292,97),(.69,.665,.605))
plume('Great tower • hearth',(-6.2-3.71*.7986-1.36*.6018,4-3.71*.6018+1.36*.7986,25.87),8.35)
plume('Kitchen • morning fire',(-10.59+1.2*cos(.53)+.72*sin(.53),19.63-1.2*sin(.53)+.72*cos(.53),15.305),6.8)
s['Scope']='04 | Sunrise, mist, pennon, smoke, water and breeze. Locked cameras.'
cams=sorted([o for o in s.objects if o.type=='CAMERA'],key=lambda o:o.name)
s.camera=cams[6]
cams[6].rotation_euler=(V((-23,12,10.13))-cams[6].location).to_track_quat('-Z','Y').to_euler()
for screen in b.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':a.spaces.active.camera=s.camera
s.render.filepath='//frames/first-light-';s.render.resolution_x=1440;s.render.resolution_y=900;s.render.resolution_percentage=100
s.cycles.samples=8;s.cycles.volume_bounces=0;s.cycles.volume_max_steps=96;s.cycles.volume_step_rate=2.5
s.cycles.use_animated_seed=False;s.render.use_persistent_data=True
# Approximate the integral along the viewing ray. Weight three samples by local
# world-space height and advect patch densities with the wind, independent of the camera.
# Keep the full volumes as an optional alternative.
air.hide_render=smoke.hide_render=True
air.hide_viewport=smoke.hide_viewport=True
slices=collection('33   Chimney wisps | moving density')
mist=b.data.node_groups.new('Ewenny | height and distance mist','ShaderNodeTree')
mist.interface.new_socket(name='Surface',in_out='INPUT',socket_type='NodeSocketShader')
mist.interface.new_socket(name='Hazed',in_out='OUTPUT',socket_type='NodeSocketShader')
nt=mist
i=node('GroupInput',580,-400);out=node('GroupOutput',1280,45)
g=node('NewGeometry',-2180,0);cam=node('CameraData',-2180,-300)
distance=cam.outputs['View Distance']
delta=vec('SCALE',g.outputs['Incoming'],(1,1,1),-1950,-220)
link(distance,delta.node.inputs['Scale'])
for j,portion in enumerate([.16,.47,.79]):
 y=(1-j)*560
 off=vec('MULTIPLY',delta,(portion,)*3,-1720,y)
 at=vec('ADD',g.outputs['Position'],off,-1500,y)
 zz=xyz(at,-1290,y+100)[2]
 softness=mathop('MULTIPLY',mathop('SUBTRACT',8.47,zz,-1050,y+140),.24,-850,y+160,True)
 mistpos=drift(at,(.85,.38,.041),-1260,y-60)
 pn=noise(vec('MULTIPLY',mistpos,(.86,1.2,2.86),-1025,y-54),.078,2,-810,y-70)
 patches=mathop('MULTIPLY',mathop('SUBTRACT',pn,.31,-593,y-81),3.12,-402,y-101,True)
 val=mathop('MULTIPLY',patches,softness,-183,y)
 if j==0:avg=val
 else:avg=mathop('ADD',avg,val,30,y+200)
depth=mathop('MULTIPLY',distance,.00187,36,302)
f=mathop('MULTIPLY',depth,avg,236,200,True)
mask=mathop('MULTIPLY',f,node('LightPath',280,-250).outputs['Is Camera Ray'],481,155)
hue=node('Emission',533,-105);hue.inputs[0].default_value=(.89,.779,.67,1)
mix=node('MixShader',893,10);link(mask,mix.inputs[0]);link(i.outputs[0],mix.inputs[1]);link(hue.outputs[0],mix.inputs[2]);link(mix.outputs[0],out.inputs[0])
for m in list(b.data.materials):
 if not m.node_tree:continue
 nt=m.node_tree
 output=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None)
 if not output or not output.inputs[0].links:continue
 src=output.inputs[0].links[0].from_socket;output.location.x+=250
 groupnode=node('Group',output.location.x-229,output.location.y);groupnode.node_tree=mist
 link(src,groupnode.inputs[0]);link(groupnode.outputs[0],output.inputs[0])
# Sample the procedural plume density on a set of vertical sections through the same 3D field.
for o in smoke.objects:
 v=coords(o);lo=v.min(0);hi=v.max(0);L=hi[2]-lo[2]
 x=(lo[0]+hi[0])/2-.42*L;y=(lo[1]+hi[1])/2-.18*L
 vs=[];fs=[]
 for j in range(9):
  q=(j-4)*.44
  a=len(vs)
  for h,k in [(0,-.16),(0,.16),(1,1.65),(1,.43)]:
   vs.append((x+.913*k*L-.408*q,y+.408*k*L+.913*q,lo[2]+h*L))
  fs.append((a,a+1,a+2,a+3))
 ob=mesh(slices,o.name+' • sections',vs,fs)
 ob.visible_shadow=ob.visible_diffuse=ob.visible_glossy=ob.visible_transmission=False
 mat=o.data.materials[0].copy();ob.data.materials.append(mat);nt=mat.node_tree
 output=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
 nt.links.remove(output.inputs['Volume'].links[0])
 source=next(n for n in nt.nodes if n.type=='EMISSION')
 rho=source.inputs[1].links[0].from_socket
 source.inputs[1].default_value=1.0;nt.links.remove(source.inputs[1].links[0])
 fac=mathop('MULTIPLY',rho,.63,484,-223,True)
 trans=node('BsdfTransparent',524,-460)
 mx=node('MixShader',761,-203);link(fac,mx.inputs[0]);link(trans.outputs[0],mx.inputs[1]);link(source.outputs[0],mx.inputs[2]);link(mx.outputs[0],output.inputs[0])
 mat.cycles.emission_sampling='NONE'
s.cycles.transparent_max_bounces=20
# Haze is camera-only, so avoid turning every leaf into a sampled emitter.
for m in b.data.materials:m.cycles.emission_sampling='NONE'


s.frame_set(1)
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('First-Light.blend'),compress=True)
if '--' in sys.argv:
 s.render.resolution_percentage=43;s.cycles.samples=3
 for job in sys.argv[sys.argv.index('--')+1:]:
  k,f=map(int,job.split('-'));s.camera=cams[k-1];s.frame_set(f);s.render.filepath='//draft-'+job+'.png'
  b.ops.render.render(write_still=True)
