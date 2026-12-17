"""Run via Blender --background --factory-startup --python-exit-code 1 --python tools/cycles.py -- name density samples bounces"""
import bpy as b, numpy as np, json, math, hashlib, sys, time
from pathlib import Path
from mathutils import Vector
from collections import Counter
name,ds,ns,bs=sys.argv[sys.argv.index('--')+1:]
density,samples,bounces=map(int,[ds,ns,bs])
started=time.perf_counter()
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
path=Path('work')/name
path.mkdir(exist_ok=True)
data=json.loads(Path('work/scene.json').read_bytes())
rig=json.loads(Path('src/rig.json').read_text())
# Average linear albedo proxies for diffuse interreflection. No surface colour in output.
colors=[(.25,.225,.19),(.49,.405,.31),(.075,.085,.10),(.175,.09,.042),(.089,.046,.023),(.03,.028,.026),(.29,.17,.055),(.59,.49,.38),(.011,.009,.007),(.36,.021,.018),(.58,.43,.21),(.38,.2,.095),(.32,.305,.255),(.42,.36,.268),(.29,.27,.251),(.14,.132,.114),(.19,.114,.066),(.092,.062,.038),(.036,.026,.017),(.079,.063,.051),(.212,.186,.14),(.225,.206,.18),(.29,.263,.22),(.135,.125,.058)]
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES';s.cycles.device='CPU';s.render.threads_mode='FIXED';s.render.threads=5
s.cycles.samples=samples;s.cycles.max_bounces=bounces;s.cycles.diffuse_bounces=bounces
s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.cycles.seed=129
s.render.bake.use_clear=True;s.render.bake.margin=3;s.render.bake.margin_type='EXTEND'
target=[];context=[];ids=set()
# Work in east, north, elevation. Retain the order of every source face.
for id,zone,m,vertices,tone in data['polygons']:
 pts=list(map(Vector,vertices));c=sum(pts,Vector())/len(pts)
 if m in (9,10) and zone in ('keep','gate'):continue
 f=(vertices,m)
 size=0
 if zone=='facing':size=.89 if c.z>10 and -16<c.x<2 and -6<c.y<13 else .58
 if zone=='gate':size=1
 if zone=='bridge':size=.74
 if zone=='keep':size=.6 if c.z<18.2 else .42
 if zone=='curtain':size=.46 if c.x<14 and c.y<0 else .27
 if zone=='wings':size=.33
 if zone=='hall':size=.59 if c.y<26 else .34
 if zone in ('lodging','kitchen'):size=.38
 if zone=='yard':size=.72
 if zone=='offices':size=.84
 if zone=='outer':size=.26
 if not size or (zone!='facing' and max(q.z for q in pts)<7.5) or id in ids:
  context.append(f);continue
 u=(pts[1]-pts[0]).normalized()
 v=(pts[-1]-pts[0]);v=(v-u*v.dot(u)).normalized()
 if u.cross(v).length<.95:continue
 xy=[(u.dot(p-c),v.dot(p-c)) for p in pts]
 lo=list(map(min,zip(*xy)));hi=list(map(max,zip(*xy)))
 dims=[hi[j]-lo[j] for j in [0,1]]
 if min(dims)<.0001:continue
 # Tiny bevels and metalwork cast shadows but need no dedicated charts.
 if zone not in ('gate','bridge','facing') and (min(dims)<.078 or dims[0]*dims[1]<.035):
  context.append(f);continue
 ids.add(id)
 bounds=[max(4,2*math.ceil(k*density*size/2)) for k in dims]
 uv=[[(q[j]-lo[j])/dims[j] for j in [0,1]] for q in xy]
 target.append((bounds,id,vertices,m,uv,zone))
# For the local pass retain every occluder and re-trace the new work and
# nearby curtain surfaces. The full atlas can also be rebuilt from scratch.
if name=='south':
 prior=json.loads(Path('../Ogmore-Three-Phase5C-PlusPlus/bake/charts.json').read_bytes())['coords']
 retained=[]
 for entry in target:
  bounds,key,verts,mat,uv,zone=entry
  center=sum(map(Vector,verts),Vector())/len(verts)
  u=.895414*(center.x-13.7991)+.445234*(center.y+8.0662)
  v=-.445234*(center.x-13.7991)+.895414*(center.y+8.0662)
  if zone=='offices' or key not in prior or (-9.45<u<8.6 and -6.25<v<4.55):
   retained.append(entry)
  else:context.append((verts,mat))
 target=retained
# A small, separately traced probe strip. Directions are world axes.
a=math.radians(37);D=Vector((math.cos(a),math.sin(a),0))
origin=Vector((-2.7,-6.95,10.68))
probe=[]
positions=[origin+D*((j-6)*.6) for j in range(13)]
for stop,count in [((3.4,2.5,10.46),6),((5.65,13.2,10.28),11),((4.54,21.48,10.14),11),((4.42,22.76,10.14),6)]:
 start=positions[-1]
 positions.extend(start.lerp(Vector(stop),k/count) for k in range(1,count+1))
for j,center in enumerate(positions):
 for k,normal in enumerate([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]):
  n=Vector(normal);u=n.orthogonal().normalized();v=n.cross(u)
  vertices=[tuple(center+.035*(n+x*u+y*v)) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  target.append(([6,6],f'sample-{j}-{k}',vertices,0,[[0,0],[1,0],[1,1],[0,1]],'probe'))
width=3072
rects=[];charts={};x=0;y=0;row=0;receivers=[]
# Independent bands within the shared atlas. All groups see all occluders.
bands={};last=None
for (w,h),id,verts,m,uv,zone in sorted(target,key=lambda item:(item[-1],-item[0][1])):
 if zone!=last:
  y+=row;x=0;row=0;bands[zone]=y;last=zone
 if x+w+8>width:y+=row;x=row=0
 assert w+8<=width
 xy=[[round(x+4.5+(w-1)*i,4),round(y+4.5+(h-1)*j,4)] for i,j in uv]
 charts[id]=xy
 rects.append([id,x+4,y+4,w,h,zone])
 entry=(verts,m,xy)
 (probe if zone=='probe' else receivers).append(entry)
 x+=w+8;row=max(row,h+8)
height=math.ceil((y+row)/32)*32
assert height<=8192
stride=math.isqrt(len(data['grid']))
assert stride*stride==len(data['grid'])
for i in range(stride*(stride-1)):
 if i%stride==stride-1:continue
 for tri in [(i,i+1,i+stride),(i+1,i+stride+1,i+stride)]:context.append(([data['grid'][j] for j in tri],23))
print('Atlas',width,height,len(receivers),len(context),Counter(e[-1] for e in target),flush=True)
image=b.data.images.new('Energy',width,height,alpha=True,float_buffer=True)
image.colorspace_settings.name='Non-Color'
mats=[]
for j,c in enumerate(colors):
 mat=b.data.materials.new('diffuse '+str(j));mat.use_nodes=True
 tree=mat.node_tree;tree.nodes.clear()
 diff=tree.nodes.new('ShaderNodeBsdfDiffuse');diff.inputs['Color'].default_value=(*c,1)
 output=tree.nodes.new('ShaderNodeOutputMaterial');tree.links.new(diff.outputs[0],output.inputs[0])
 tex=tree.nodes.new('ShaderNodeTexImage');tex.image=image;tree.nodes.active=tex
 mats.append(mat)
def obj(label,polys,receive=False):
 points=[];indices=[];uv=[];ix=[]
 for item in polys:
  verts,m=item[:2]
  indices.append(list(range(len(points),len(points)+len(verts))));points.extend(verts);ix.append(m)
  if receive:uv.extend([(i/width,j/height) for i,j in item[2]])
 mesh=b.data.meshes.new(label);mesh.from_pydata(points,[],indices);mesh.update()
 for mat in mats: mesh.materials.append(mat)
 mesh.polygons.foreach_set('material_index',np.asarray(ix,dtype='i'))
 if receive:
  layer=mesh.uv_layers.new(name='bakeUV');layer.data.foreach_set('uv',np.asarray(uv,dtype='f').ravel())
 ob=b.data.objects.new(label,mesh);s.collection.objects.link(ob);ob.select_set(receive)
 return ob
obj('surrounds',context)
receiving=obj('architecture',receivers,True)
samplesObj=obj('probes',probe,True);samplesObj.visible_diffuse=False;samplesObj.visible_shadow=False
b.context.view_layer.objects.active=receiving
sky=(.36,.426,.526)
world=s.world=b.data.worlds.new('Sky');world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(*sky,1)
light=b.data.lights.new('Afternoon sun','SUN')
sun=b.data.objects.new('Sun',light);s.collection.objects.link(sun)
# Shared diffuse sky at full density. Each sun adds indirect light only.
# All chart origins and widths are even, so half-scale texels never straddle charts.
light.angle=.009
def bake(kind,key,w,h):
 b.context.view_layer.update()
 res=b.ops.object.bake(type='DIFFUSE',pass_filter={kind},margin=2,margin_type='EXTEND',use_clear=True)
 assert 'FINISHED' in res
 pixels=np.empty(w*h*4,dtype='f')
 image.pixels.foreach_get(pixels)
 pixels.reshape(h,w,4)[:,:,:3].copy().tofile(path/(key+'.f32'))
 print('Pass',key,round(time.perf_counter()-started,2),np.percentile(pixels[::4],[50,90,99,100]),flush=True)
light.energy=0
for kind in ['DIRECT','INDIRECT']:bake(kind,kind,width,height)
world.node_tree.nodes.get('Background').inputs[1].default_value=0
image.scale(width//2,height//2)
s.cycles.samples=max(24,samples)
for i,(_,direction,rgb,power,*_) in enumerate(rig['lights'][:3]):
 sun.rotation_euler=(-Vector(direction)).to_track_quat('-Z','Y').to_euler()
 light.color=[(((rgb>>k&255)/255+.055)/1.055)**2.4 for k in [16,8,0]]
 light.energy=power
 bake('INDIRECT','sun'+str(i),width//2,height//2)
meta=dict(positions=[list(q) for q in positions],bands=bands,width=width,height=height,rects=rects,charts=charts,sky=sky,sun=rig['lights'][0],lights=rig['lights'],colors=colors,
 density=density,samples=samples,bounces=bounces,seconds=round(time.perf_counter()-started,2),device='CPU, five threads',version=b.app.version_string,
 scene=digest('work/scene.json'),script=digest(__file__))
(path/'meta.json').write_text(json.dumps(meta))
print('DONE',name,meta['seconds'],flush=True)
