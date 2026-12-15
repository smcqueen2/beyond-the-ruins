"""Blender 5.3. Run in a fresh background process. No add-ons required."""
import bpy as b,numpy as np,json,os,sys
from mathutils import Vector
from math import radians
os.chdir(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.unit_settings.system='METRIC'
s['CRS']='EPSG:27700 | add E 288186, N 176960 | +Y grid north | metres'
s['Citation']='Contains public sector information licensed under the Open Government Licence v3.0. Welsh Government / Natural Resources Wales LiDAR via DataMapWales. Cadw GM184 and GM037.'
s['Scope']='Geography | 1 m at centre | illustrative banks and water | architecture shown as temporary volumes only'
def collection(name):
 c=b.data.collections.new(name);s.collection.children.link(c);return c
land=collection('01   Terrain   /   BNG')
reach=collection('02   Water extent   /   interpretation')
cross=collection('03   GM184   /   crossing guides')
castle=collection('04   GM037   /   temporary massing')
views=collection('05   Review views')
def obj(c,name,me):
 o=b.data.objects.new(name,me);c.objects.link(o);return o
def material(name,color,rough=.77):
 m=b.data.materials.new(name);m.diffuse_color=(*color,1)
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough
 return m
earth=material('Relief   /   meadow',(.26,.32,.12))
river=material('Water   /   reference stage',(.025,.125,.135),.34)
clay=material('Plaster   /   building envelope',(.73,.62,.44))
wall=material('Plaster   /   enclosure',(.56,.48,.355))
wood=material('Timber   /   bridge line',(.26,.14,.069))
rock=material('Crossing markers',(.36,.31,.236))
# Height, slope and mottling separate the low margins from the higher ground.
def colour_land():
 n=earth.node_tree.nodes;link=earth.node_tree.links.new
 def node(t,x,y):
  v=n.new('ShaderNode'+t);v.location=(x,y);return v
 def op(mode,a,c,x,y):
  m=node('Math',x,y);m.operation=mode
  for i,p in enumerate([a,c]):
   if isinstance(p,float):m.inputs[i].default_value=p
   else:link(p,m.inputs[i])
  return m.outputs[0]
 geo=node('NewGeometry',-1440,0)
 xyz=node('SeparateXYZ',-1220,220);link(geo.outputs['Position'],xyz.inputs[0])
 slope=node('SeparateXYZ',-1220,-120);link(geo.outputs['Normal'],slope.inputs[0])
 elev=node('MapRange',-1030,280);link(xyz.outputs[2],elev.inputs[0])
 for i,val in enumerate([4.32,6.12,.05,.6]):elev.inputs[i+1].default_value=val
 noise=node('TexNoise',-1010,-310);link(geo.outputs['Position'],noise.inputs['Vector'])
 noise.inputs['Scale'].default_value=.09;noise.inputs['Detail'].default_value=6.0
 f=op('ADD',op('SUBTRACT',noise.outputs[0],.5,-750,-160),op('MULTIPLY',elev.outputs[0],slope.outputs[2],-750,150),-535,65)
 ramp=node('ValToRGB',-305,100);link(f,ramp.inputs[0])
 ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
 for i,(p,col) in enumerate([(0,(.108,.077,.044)),(.23,(.27,.21,.113)),(.4,(.185,.215,.08)),(.64,(.29,.326,.105)),(1,(.44,.36,.15))]):
  e=ramp.color_ramp.elements.new(p) if i else ramp.color_ramp.elements[0];e.color=(*col,1)
 bs=n.get('Principled BSDF');bs.location=(45,100);n.get('Material Output').location=(435,100)
 link(ramp.outputs[0],bs.inputs['Base Color'])
colour_land()
def surface(c,name,v,f,m):
 me=b.data.meshes.new(name);me.vertices.add(len(v));me.vertices.foreach_set('co',np.asarray(v,'f').ravel())
 me.loops.add(f.size);me.loops.foreach_set('vertex_index',np.asarray(f,'i').ravel())
 me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype='i'))
 me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
 me.update(calc_edges=True);me.materials.append(m)
 return obj(c,name,me)
data=np.load('Landscape.npz')
a=data['x'];h=data['heights'];n=len(a)
x,y=np.meshgrid(a,data['y'])
idx=np.arange(n*n).reshape(n,n)[:-1,:-1].reshape(-1,1)
terrain=surface(land,'Castle site   /   140 m square',np.stack([x,y,h],-1).reshape(-1,3),idx+[0,n,n+1,1],earth)
wet=surface(reach,'Ewenny   /   crossing reach',data['water'],data['faces'],river)
wet['water at stones']='4.38 m in model | assumed'
def block(c,name,plan,base,top,m,bevel=.04):
 me=b.data.meshes.new(name)
 p=np.array(plan)
 if np.linalg.det([p[1]-p[0],p[2]-p[1]])<0:p=p[::-1]
 me.from_pydata([(x,y,z) for z in (base,top) for x,y in p],[],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
 me.materials.append(m);o=obj(c,name,me)
 if bevel:
  mod=o.modifiers.new('Edge','BEVEL');mod.width=bevel;mod.segments=2
 return o
def strip(p,q,w,over=.0):
 t=(q-p)/np.linalg.norm(q-p);k=np.array([-t[1],t[0]])*w/2
 return [p-k-over*t,q-k+over*t,q+k+over*t,p+k-over*t]
P={k:np.array(v) for k,v in json.load(open('Layout.json')).items()}
for k,base,top in [('keep',6,23.6),('gate',7.6,16),('hall',5.6,14.7),('cellar',6.3,12.6),('bridge',8.65,9.14)]:
 block(castle,k.title(),P[k],base,top,wood if k=='bridge' else clay)
for i,(p,q) in enumerate(zip(P['ward'],P['ward'][1:])):
 if i==10:continue
 block(castle,'Curtain %02d'%i,strip(p,q,1.34,.29),4.85,14.15+.012*i,wall)
for i,pt in enumerate(P['stones']):
 k=np.array([.948,.317])*.485
 block(cross,'GM184   %02d'%(i+1),strip(pt-k,pt+k,.60),3.63,4.74,rock,.06)
assert len(cross.objects)==41

prior=collection('06   Earlier masonry   /   hypothetical c.1280')
buff=material('Uncertain earlier structure',(.60,.35,.17))
house=block(prior,'Earlier building   /   indicative volume only',P['precursor'],5.45,11.45,buff)
house['status']='8 x 5 m proxy. Footprint and survival in 1280 uncertain.'
later=collection('07   Later courthouse   /   reference only')
guide=material('Present ruin outline',(.08,.35,.39))
for i,(pt,end) in enumerate(zip(P['court'],np.roll(P['court'],-1,axis=0))):
 block(later,'Courthouse footprint %d'%i,strip(pt,end,.24),5.5,8.65,guide)
later.hide_render=True;later.hide_viewport=True
# The exposed cut around the local site is a presentation base.
edge=collection('08   Model base')
rim=material('Cut face',(.147,.108,.071))
grid=np.arange(n*n).reshape(n,n)
perimeter=np.r_[grid[0,:-1],grid[:-1,-1],grid[-1,:0:-1],grid[:0:-1,0]]
v=np.stack([x,y,h],-1).reshape(-1,3)[perimeter];bottom=v.copy();bottom[:,2]=0
k=np.arange(len(v));j=np.roll(k,-1)
side=surface(edge,'Site section',np.vstack([v,bottom]),np.stack([k,j,j+len(k),k+len(k)],1),rim)
side.data.polygons.foreach_set('use_smooth',np.zeros(len(k),bool))
block(edge,'Plinth',[(-81.5,-60.5),(58.5,-60.5),(58.5,79.5),(-81.5,79.5)],-1.5,.02,rim,0)
for axis,bound in [(0,-81.5),(0,58.5),(1,-60.5),(1,79.5)]:
 pts=data['water'];r=pts[pts[:,axis]==bound];r=r[np.argsort(r[:,1-axis])]
 if len(r)<2:continue
 r[:,axis]+=np.sign(bound)*.012;low=r.copy();low[:,2]=3.79
 i=np.where(np.diff(r[:,1-axis])<1.1)[0]
 surface(edge,'Water section',np.vstack([r,low]),np.stack([i,i+1,i+1+len(r),i+len(r)],1),river)
# Review cameras only. No time-dependent features.
def camera(name,pos,look,lens):
 cam=obj(views,name,b.data.cameras.new(name));cam.location=pos;cam.rotation_euler=(Vector(look)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=lens;cam.data.clip_end=4500;cam.data.clip_start=.15
 return cam
def ortho(name,pos,target,width):
 cam=camera(name,pos,target,50);cam.data.type='ORTHO';cam.data.ortho_scale=width;return cam
aerial=ortho('A   /   Crossing and both wards',(-30,175,262),(-11,12,7),113)
landing=camera('B   /   From the crossing',(-68,57,14),(-11,6,10),31)
site=ortho('C   /   Full model',(-125,196,219),(-11.5,9.5,5),254)
s.camera=aerial
sun=obj(views,'Study light',b.data.lights.new('Late afternoon','SUN'));sun.data.energy=3.25;sun.data.angle=.075
sun.data.color=(1,.839,.636);sun.rotation_euler=Vector((.9,-.22,-.78)).to_track_quat('-Z','Y').to_euler()
s.world=b.data.worlds.new('Skylight');s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.49,.67,.94,1)
s.render.engine='CYCLES';s.cycles.samples=6;s.cycles.use_denoising=True;s.cycles.max_bounces=2
s.view_settings.look='AgX - Medium High Contrast'
s.render.resolution_x=1440;s.render.resolution_y=1080
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.filepath='//Aerial.png'
for screen in b.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.clip_end=4500;space.overlay.show_overlays=False
   space.region_3d.view_perspective='CAMERA';space.region_3d.view_camera_zoom=9
   space.shading.color_type='MATERIAL';space.shading.show_cavity=True
s.render.use_file_extension=True
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Ogmore-Focus.blend'),compress=True)
if '--' in sys.argv:
 for key in sys.argv[sys.argv.index('--')+1:]:
  s.camera={'Aerial':aerial,'Landing':landing,'Site':site}[key]
  s.render.filepath='//'+key+'.png'
  b.ops.render.render(write_still=True)
