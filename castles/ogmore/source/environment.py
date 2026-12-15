"""Ogmore c.1280 | Phase 3, site environment. Run in Blender 5.3."""
import os,sys,random,math,json,time
import bpy as b,numpy as np
from math import sin,cos,pi,hypot,sqrt
from mathutils import Vector as V
os.chdir(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.open_mainfile(filepath=os.path.abspath('Ogmore-1280.blend'))
s=b.context.scene
P=json.load(open('Layout.json'))
def group(n):return next(c for c in s.collection.children if c.name.startswith(n))
def collection(name):
 c=b.data.collections.new(name);s.collection.children.link(c);return c
land=group('01').objects[0];water=group('02').objects[0];markers=group('03')
from mathutils.bvhtree import BVHTree
groundtree=BVHTree.FromObject(land,b.context.evaluated_depsgraph_get())
def height(x,y):
 return groundtree.ray_cast((x,y,70),(0,0,-1))[0][2]
random.seed(407);np.random.seed(407);R=random.uniform;pick=random.choice
def material(name,color=(.24,.23,.18),rough=.79):
 global M,bs,geo,nt
 M=b.data.materials.new(name);M.diffuse_color=(*color,1);nt=M.node_tree
 bs=nt.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough
 geo=node('NewGeometry',-1800,0).outputs['Position']
 return M
def node(k,x,y):
 n=nt.nodes.new('ShaderNode'+k);n.location=(x,y);return n
def plug(out,inp):
 if hasattr(out,'node'):nt.links.new(out,inp)
 else:inp.default_value=out
def op(mode,a,d,x=-610,y=0,clip=False):
 n=node('Math',x,y);n.operation=mode;n.use_clamp=clip;plug(a,n.inputs[0]);plug(d,n.inputs[1]);return n.outputs[0]
def vector(sc,x,y,src=None):
 n=node('VectorMath',x,y);n.operation='MULTIPLY';plug(geo if src is None else src,n.inputs[0]);plug(sc,n.inputs[1]);return n.outputs[0]
def noise(scale,detail,x,y,vec=None):
 n=node('TexNoise',x,y);plug(geo if vec is None else vec,n.inputs[0]);n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail
 return n.outputs[0]
def mix(a,d,f,x,y,mode='MIX'):
 n=node('MixRGB',x,y);n.blend_type=mode
 for i,v in enumerate((f,a,d)):plug(v,n.inputs[i])
 return n.outputs[0]
def ramp(inp,cols,x,y):
 n=node('ValToRGB',x,y);r=n.color_ramp
 r.elements.remove(r.elements[1])
 for i,(pos,col) in enumerate(cols):
  e=r.elements.new(pos) if i else r.elements[0]
  e.position=pos;e.color=(*col,1)
 plug(inp,n.inputs[0]);return n.outputs[0]
def bump(h,amp,dist,x,y,incoming=None):
 n=node('Bump',x,y);n.inputs['Strength'].default_value=amp;n.inputs['Distance'].default_value=dist;plug(h,n.inputs['Height'])
 if incoming is not None:plug(incoming,n.inputs['Normal'])
 return n.outputs['Normal']
def load(name):
 im=b.data.images.load(os.path.abspath('maps/'+name),check_existing=True)
 if 'relief' in name:im.colorspace_settings.name='Non-Color'
 if not im.packed_file:im.pack()
 return im
def texture(name,size,x,y,box=False):
 v=vector((1/size,)*3,x-210,y)
 result=[]
 for j,kind in enumerate(['color','relief']):
  n=node('TexImage',x,y-j*288)
  if box:n.projection='BOX';n.projection_blend=.33
  n.image=load(name+'_'+kind+'.jpg');plug(v,n.inputs[0]);result.append(n.outputs[0])
 return result
def surface(col,norm):
 bs.location=(430,200);nt.nodes.get('Material Output').location=(745,200)
 plug(col,bs.inputs['Base Color']);plug(norm,bs.inputs['Normal'])
def field(obj,key,arr):
 a=obj.data.attributes.new(key,'FLOAT','POINT');a.data.foreach_set('value',np.asarray(arr,'f').ravel())
def attr(key,x,y):
 n=node('Attribute',x,y);n.attribute_name=key;return n.outputs['Fac']
def pts(ob):return np.array([v.co[:] for v in ob.data.vertices])
# Map a narrow riparian belt from the actual open-water mask, rather than elevation alone.
wet=np.zeros((141,141),bool);waterpts=pts(water)
wet[np.rint(79.5-waterpts[:,1]).astype(int),np.rint(waterpts[:,0]+81.5).astype(int)]=True
wet&=pts(land)[:,2].reshape(141,141)<4.4
def expand(m):
 t=np.pad(m,1);return np.logical_or.reduce([t[i:i+141,j:j+141] for i in range(3) for j in range(3)])
shore=expand(wet)&expand(~wet)
band=shore.copy();dist=(~band).astype(float)
for i in range(9):band=expand(band);dist+=(~band)
def index(x,y):return round(79.5-y),round(x+81.5)
# Lines of use through the two wards and to the bank.
routes=[
 (1.34,[(-30,-59),(-30,-45),(-29,-36),(-23,-26),(-15.7,-18),(-2.7,-6.95),(3,-2),(5,4),(6,11),(9,18),(9.7,22.4)]),
 (.88,[(4,2),(1,3),(-2.4,6.9)]),(.91,[(5,5),(9,6),(12.7,8.5)]),
 (.92,[(6,11),(1,14),(-6,15),(-11,17)]),(.89,[(3,-2),(10,-6),(17,-7)]),
 (1.12,[(-23,-26),(-26,-22),(-29.4,-17.4)]),
 (.82,[(-37.55,12.8),(-35,8),(-30,4),(-24.5,2.5),(-18.0,1.9),(-16.1,-3),(-19,-7.9),(-20,-13),(-20,-21)]),
 (1.0,[(-48.55,46),(-50,50),(-55,55),(-58,62),(-57,72),(-60,79.5)])]
def wear(X,Y):
 a=np.zeros_like(X,dtype=float)
 for w,path in routes:
  for (x,y),(u,v) in zip(path,path[1:]):
   dx=u-x;dy=v-y;t=np.clip(((X-x)*dx+(Y-y)*dy)/(dx*dx+dy*dy),0,1)
   a=np.maximum(a,1.5-np.hypot(X-x-t*dx,Y-y-t*dy)/(w*1.15))
 return np.clip(a,0,1)
X,Y,Z=pts(land).T
trails=wear(X,Y)
field(land,'footfall',trails);field(land,'river_margin',np.clip(1-dist*.33,0,1))
field(land,'scree',np.clip(np.hypot(*np.gradient(Z.reshape(141,141)))*1.25-.24,0,1))
land.data.materials[0]=material('Floodplain • turf, road dust and shingle')
grass,gh=texture('grass_ground',3.5,-1390,1470)
pasture,ph=texture('aerial_grass_rock',14,-1390,845)
dirt,dh=texture('rock_path',3.8,-1390,230)
stones,sh=texture('river_small_rocks',3.2,-1390,-390)
coarse=noise(.23,5,-1420,-1050);fine=noise(3.6,4,-1180,-1090)
var=op('SUBTRACT',op('ADD',coarse,fine,-950,-1060),1.,-760,-1060)
path=op('ADD',attr('footfall',-955,-40),var,-715,20,True)
margin=op('ADD',attr('river_margin',-1000,-370),attr('scree',-1000,-600),-750,-440)
margin=op('ADD',margin,var,-535,-410,True)
g=mix(grass,pasture,.37,-950,1160)
g=mix(g,(.74,1.34,.86,1),1.,-726,1150,'MULTIPLY')
g=mix(g,ramp(coarse,[(.23,(.38,.47,.29)),(.53,(1,1,.87)),(.8,(1.76,1.57,1.31))],-960,810),.83,-492,1020,'MULTIPLY')
g=mix(g,mix(dirt,(1.42,1.28,1.1,1),1.,-680,405,'MULTIPLY'),path,-254,712)
color=mix(g,stones,margin,25,520)
h=mix(mix(gh,dh,path,-345,150),sh,margin,-104,165)
surface(color,bump(h,.76,.097,180,-115,bump(ph,.38,.12,-98,-125)))
# Sky texture is a reflection and background plate. Retain the study sun.
nt=s.world.node_tree;bg=nt.nodes.get('Background')
sky=node('TexEnvironment',-622,160);sky.image=load('kloofendal_48d_partly_cloudy_puresky_sky.hdr')
light=node('LightPath',-660,-280)
probe=op('MAXIMUM',light.outputs['Is Camera Ray'],light.outputs['Is Glossy Ray'],-430,-232)
ref=mix((.49,.605,.77,1),sky.outputs[0],probe,-179,210);plug(ref,bg.inputs[0])
bg.inputs[1].default_value=.93
# Static water normals: long surface undulations, short ripples and shallow water near the margins.
field(water,'nearshore',np.array([max(0,1-dist[index(x,y)]*.265) for x,y,z in waterpts]))
water.data.materials[0]=material('Ewenny • wind ripples and shallows',(.029,.091,.071),.089)
bs.inputs['IOR'].default_value=1.333;bs.inputs['Transmission Weight'].default_value=.28
u=vector((.53,1.35,.5),-1530,25);v=vector((.28,1.2,.5),-1520,-450)
large=noise(1.9,3,-1270,110,u);small=noise(10,2,-1260,-324,v)
tint=ramp(noise(.29,4,-1280,588),[(.28,(.009,.036,.036)),(.62,(.022,.079,.07)),(.87,(.058,.124,.094))],-970,524)
surface(mix(tint,(.087,.091,.053,1),attr('nearshore',-890,234),-450,458),bump(small,.42,.017,-320,-250,bump(large,.66,.068,-714,-32)))
# Rock and bark materials use world-space projections.
def stone_mat(name,factor):
 m=material(name);c,h=texture('mossy_rock',1.75,-1230,560,True)
 n=node('SeparateXYZ',-1180,-212);plug(geo,n.inputs[0])
 height=op('MULTIPLY',op('SUBTRACT',n.outputs[2],4.36,-990,-250),6.0,-772,-250,True)
 col=mix(c,(factor,factor*.94,factor*.87,1),1.,-715,517,'MULTIPLY')
 wet=mix(col,(.30,.33,.30,1),1.,-474,276,'MULTIPLY')
 plug(op('ADD',op('MULTIPLY',height,.51,-410,-283),.22,-224,-276),bs.inputs['Roughness'])
 surface(mix(wet,col,height,-146,500),bump(h,.65,.077,-115,60));return m
rock=[stone_mat('River limestone '+str(i),v) for i,v in enumerate([.77,1.14,1.6,2.04])]
bark=material('Rough bark')
c,h=texture('bark_willow',1.85,-1240,390,True);surface(c,bump(h,.73,.12,-461,0))
print('Surface maps packed',flush=True)
def obj(col,name,me):
 ob=b.data.objects.new(name,me);col.objects.link(ob);return ob
def mesh(col,name,vs,fs,palette,indices,smooth=False):
 me=b.data.meshes.new(name);me.from_pydata(vs,[],fs)
 for m in palette:me.materials.append(m)
 me.polygons.foreach_set('material_index',np.asarray(indices,'i').ravel())
 if smooth:me.polygons.foreach_set('use_smooth',np.ones(len(fs),bool))
 me.update();return obj(col,name,me)
def weathered(col,name,x,y,z,w,d,h,rot,mat,step=False):
 # Eroded elliptical corners of a broadly rectangular block. The footprint centre is fixed.
 vs=[];fs=[];k=16 if step else 8
 power=.42 if step else .83
 t=[i*2*pi/k+R(-.085,.085) for i in range(k)]
 xy=[(math.copysign(abs(cos(a))**power,cos(a))*R(.88,1.06),math.copysign(abs(sin(a))**power,sin(a))*R(.91,1.04)) for a in t]
 for j,(level,scale) in enumerate([(-1,.98),(-.19,1.04),(-.046,.98),(0,.83)]):
  for a,e in xy:
   A=a*w*.5*scale;E=e*d*.5*scale
   vs.append((x+A*cos(rot)-E*sin(rot),y+A*sin(rot)+E*cos(rot),z+level*h+R(-1,1)*(.009 if j==3 else .032)*h))
  if j:
   for i in range(k):
    a=(j-1)*k+i;e=(j-1)*k+(i+1)%k;fs.append((a,e,e+k,a+k))
 fs.append(tuple(reversed(range(k))));vs.append((x,y,z+.012*h))
 for i in range(k):fs.append((3*k+i,3*k+(i+1)%k,4*k))
 return mesh(col,name,vs,fs,[mat],[0]*len(fs))
steps=collection('20   Crossing | 41 worn treads')
markers.hide_render=True;markers.hide_viewport=True
foammat=material('Broken water',(.63,.71,.65),.30)
foamv=[];foamf=[]
for i,(x,y) in enumerate(P['stones']):
 ob=weathered(steps,'Crossing %02d'%(i+1),x,y,4.735+R(-.039,.035),R(.89,1.078),R(.56,.659),1.08,.323+R(-.115,.115),pick(rock[1:]),True)
 ob['axis_point']=[x,y];mod=ob.modifiers.new('Worn edges','BEVEL');mod.width=.014;mod.segments=2
 # Thin, interrupted highlights wrapping each upstream edge.
 for j in range(3):
  for sign in [-1,1]:
   for k in range(25):
    if R(0,1)<.32:continue
    def curve(t):
     a=.61+.105*j-t*1.52
     e=sign*(.33+.1*j+.19*t+.036*sin(21*t+j))*(1-math.exp(-t*11))
     return (x+a*.948-e*.317,y+a*.317+e*.948)
    X1,Y1=curve(k/25);X2,Y2=curve((k+R(.3,1.2))/25);w=R(.004,.033)/(j+1)
    h=4.383+R(0,.006);n=len(foamv)
    foamv.extend([(X1,Y1,h),(X2,Y2,h),(X2+w,Y2+w,h+.002)])
    foamf.append((n,n+1,n+2))
mesh(steps,'Surface glints • upstream shoulders',foamv,foamf,[foammat],[0]*len(foamf))
bank=collection('21   Limestone shingle and bank outcrops')
# Linked pebble geometry
shapes=[weathered(bank,'Shingle shape %02d'%i,0,0,.27,1,R(.58,.94),R(.48,.68),0,pick(rock)) for i in range(14)]
def instance(proto,c,name,x,y,z,dx,dy,dz,ang):
 ob=obj(c,name,proto.data);ob.location=(x,y,z);ob.scale=(dx,dy,dz);ob.rotation_euler[2]=ang;return ob
yy,xx=np.where(shore)
candidates=list(zip(xx-81.5,79.5-yy))
def approach(x,y):return abs((x+43.08)*.948+(y-29.47)*.317)<1.3 and -1<y<52
for j in range(2300):
 x,y=pick(candidates);x+=R(-1.8,1.8);y+=R(-1.8,1.8)
 if x< -80.5 or x>57.5 or y>78 or approach(x,y):continue
 z=height(x,y)
 if z<4.26:continue
 q=.062+.72*R(0,1)**4
 instance(pick(shapes),bank,'Bank stone',x,y,z-.034,q,q*R(.67,1.28),q*R(.58,1.14),R(0,6.28))
for j in range(240):
 x=R(-50,36);y=R(-40,39)
 if height(x,y)<4.52:continue
 if abs(height(x+.49,y)-height(x-.49,y))+abs(height(x,y-.5)-height(x,y+.5))<.78:continue
 q=R(.37,1.8);instance(pick(shapes),bank,'Moat outcrop',x,y,height(x,y)-.12,q,q*.74,q*.84,R(0,pi))
for ob in shapes:b.data.objects.remove(ob,do_unlink=True)
print('Crossing and shingle complete',flush=True)
# Darken masonry at its foot and break up pale stone with patchy lichen, leaving mesh geometry alone.
for mat in list(b.data.materials):
 if not mat.name.startswith(('Lias limestone','Sutton stone','Lime mortar','Oak ','Hewn timber')):continue
 nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');geo=nt.nodes.get('Geometry').outputs[0]
 source=bs.inputs['Base Color'].links[0].from_socket
 xyz=node('SeparateXYZ',-1350,-770);plug(geo,xyz.inputs[0])
 pat=noise(.44,5,-1290,-1120)
 ht=op('ADD',xyz.outputs[2],op('MULTIPLY',pat,4,-1010,-950),-814,-741)
 stain=op('MULTIPLY',op('SUBTRACT',12.64,ht,-603,-751),.31,-390,-767,True)
 pat2=ramp(pat,[(.22,(.45,.44,.34)),(.53,(.9,.89,.84)),(.71,(1.12,1.115,1.09))],-720,-1150)
 colour=mix(source,pat2,.72,-302,-1012,'MULTIPLY')
 plug(mix(colour,(.42,.495,.375,1),stain,26,-594,'MULTIPLY'),bs.inputs['Base Color'])
print('Stone variation complete',flush=True)

def foliage(name,rgb):
 m=material(name,rgb,.61)
 bs.inputs['Subsurface Weight'].default_value=0
 bs.inputs['Specular IOR Level'].default_value=.26
 bs.inputs['Emission Color'].default_value=(*rgb,1);bs.inputs['Emission Strength'].default_value=.144
 return m
greens=[foliage('Hedgerow • %02d'%i,c) for i,c in enumerate([(.051,.088,.016),(.111,.16,.027),(.152,.209,.045),(.228,.278,.066),(.079,.138,.029),(.062,.12,.053),(.114,.179,.064),(.184,.24,.096),(.24,.286,.103)])]
trees=collection('22   Woodland edge | branching broadleaves')
brush=collection('23   Thorn scrub and willow clumps')
def broadleaf(i,bush):
 # One branched trunk and hundreds of leafy terminal sprays. Reuse complete meshes.
 vs=[];fs=[];mids=[];tips=[]
 def branch(base,direction,length,radius,depth):
  top=base+direction*length
  joint=base+(top-base)*.55+V((R(-1,1),R(-1,1),R(-.7,.7)))*length*.11
  count=8 if depth>=3 else 5
  u=direction.orthogonal().normalized();v=direction.cross(u)
  ring=[u*cos(k*pi*2/count)+v*sin(k*pi*2/count) for k in range(count)]
  start=len(vs)
  for loc,f in [(base,1.13),(joint,.87),(top,.59)]:
   vs.extend([tuple(loc+t*radius*f) for t in ring])
  for j in range(2):
   for k in range(count):
    l=start+j*count+k;r=start+j*count+(k+1)%count;fs.append((l,r,r+count,l+count));mids.append(0)
  if depth==0:
   tips.append((joint,top));return
  seed=R(0,2*pi)
  for j in range(4 if depth>2 else 3):
   a=seed+2.4*j;off=V((cos(a),sin(a),R(.05,.74)))
   d=(direction*R(.45,1)+off*(.32 if j==0 else R(.8,1.69))).normalized()
   if d.z<-.22:d.z=.12
   branch(joint.lerp(top,1 if j==0 else R(.06,.97)),d.normalized(),length*R(.56,.81),radius*(.654 if j==0 else .535),depth-1)
 if bush:
  for j in range(5):
   a=2.4*j;branch(V((0,0,-.09)),V((cos(a),sin(a),R(.62,2))).normalized(),.48,.035,3)
 else:
  for j in range(2):
   branch(V((0,0,-.36)),V((R(-.31,.31),R(-.21,.21),1)).normalized(),R(3.25,4.42),R(.20,.28),5)
 # Scatter leaf blades in asymmetric sprays around the twig ends
 k=23 if bush else 42
 a=np.array([tuple(t[1]) for t in tips]).repeat(k,0)
 total=len(a)
 offset=np.random.normal(0,.079 if bush else .207,size=a.shape)
 a+=offset
 phi=np.random.rand(total)*2*pi;L=np.random.uniform(.049,.117,total)*(.64 if bush else 1.28)
 u=np.stack((np.cos(phi),np.sin(phi),np.random.uniform(-1.12,.65,total)),1)*L[:,None]
 v=np.stack((-np.sin(phi),np.cos(phi),np.random.uniform(-.42,.42,total)),1)*(.4*L[:,None])
 n=len(vs)
 vs.extend(np.stack((a-u*.56,a-v,a+u*.74,a+v),axis=1).reshape(-1,3).tolist())
 fs.extend((np.arange(total*4).reshape(-1,4)+n).tolist())
 tones=[1,2,2,3,4,5] if i%3 else [1,5,6,7,8,9]
 mids.extend(np.random.choice(tones,total).tolist())
 return mesh(brush if bush else trees,'Thorn' if bush else 'Broadleaf',vs,fs,[bark]+greens,mids)
treeproto=[broadleaf(i,False) for i in range(4)]
shrubproto=[broadleaf(i,True) for i in range(4)]
def plant(x,y,scale,small=False):
 z=height(x,y)
 if z<4.49 or approach(x,y):return
 proto=pick(shrubproto if small else treeproto)
 instance(proto,brush if small else trees,'Scrub' if small else 'Woodland',x,y,z-.11,scale*R(.80,1.13),scale*R(.84,1.14),scale*R(.75,1.16),R(0,6.28))
# Keep the interior open and the full crossing legible from the meadow.
for j in range(124):
 if j<52:x,y=R(-76,52),R(-56,-48)
 elif j<97:x,y=R(43,54),R(-51,37)
 else:x,y=R(-77,-60),R(-54,-24)
 plant(x,y,R(.82,1.92))
for x,y,z in [(34,37,1.0),(39,41,.94),(-53,-22,1.32),(-51,-30,.88),(-54,-17,.78),(-75,26,.9),(-80,41,1.12),(-40,65,1.14),(30,-33,1.02),(36,-35,1.2),(-48,-45,1.16)]:
 plant(x,y,z)
for j in range(430):
 if j<200:x,y=R(-78,53),R(-56,-46.9)
 elif j<330:x,y=R(38,54),R(-51,45)
 else:x,y=R(-77,-53),R(-54,-18)
 plant(x,y,R(1,3.85),True)
for cx,cy in [(-34,6),(-27,19),(-24,15),(-45,-7),(6,39),(25,44),(-61,42),(-74,32),(27,-21),(33,0),(-47,-29),(-14,-19),(-69,54),(22,-27),(17,41)]:
 for j in range(9):
  x,y=cx+R(-3,3),cy+R(-2,2)
  if wear(np.array(x),np.array(y))<.13:plant(x,y,R(.46,1.8),True)
# Filter the rim of the cropped site with layered foliage at varying heights.
random_state=random.getstate()
for j in range(81):
 x=R(-76,53);y=R(69.5,76)
 if -63<x<-55:continue
 plant(x,y,R(.52,1.65))
for j in range(275):
 x=R(-78,54);y=R(68,77)
 if not -62<x<-55:plant(x,y,R(.85,3.2),True)
for j in range(180):
 if j%2:x,y=R(-77,51),R(-56,-49)
 else:x,y=R(46,54),R(-52,42)
 plant(x,y,R(2.5,4.78),True)
for x,y,scale in [(-66,-36,1.74),(-66,-35,1.31),(41,32,1.46),(38,36,.87),(51,24,2.45),(27,-52,2.37),(-64,-41,2.19),(1,-52,2.01),(-65,39,.59),(-78,54,1.28),(-12,69,1.69)]:
 plant(x,y,scale)
random.setstate(random_state)
for ob in treeproto+shrubproto:b.data.objects.remove(ob,do_unlink=True)
print('Tree and scrub instances complete',flush=True)
# Geometry for close-up blades. Leave roads, built footprints and yards trimmed.
meadow=collection('24   Meadow grass, rushes and seed heads')
blade=[foliage('Flood meadow • %02d'%i,c) for i,c in enumerate([(.091,.126,.024),(.182,.215,.054),(.137,.204,.032),(.29,.29,.078),(.32,.268,.116),(.38,.335,.153),(.073,.132,.039),(.16,.221,.064)])]
def blades(x,y,z,h,reed):
 count=len(x)
 if not count:return
 phi=np.random.rand(count)*2*pi
 D=h*np.random.uniform(.15,.97,count)
 W=np.clip(h*.10,.008,.033)*(1 if reed else 1.37)
 end=np.stack((D*np.cos(phi)+.21*h,D*np.sin(phi),h),1)
 width=np.stack((-W*np.sin(phi),W*np.cos(phi),np.zeros(count)),1)
 base=np.stack((x,y,z-.023),1)
 middle=base+end*[.23,.23,.67]
 pts=np.stack([base-width*.5,base+width*.5,middle+width*.34,middle-width*.34,base+end],1).reshape(-1,3).astype('f')
 loop=(np.arange(count,dtype='i')[:,None]*5+np.array([0,1,2,3,3,2,4],dtype='i')).ravel()
 starts=(np.arange(count,dtype='i')[:,None]*7+np.array([0,4],dtype='i')).ravel()
 m=b.data.meshes.new('River sedges' if reed else 'Grass blades')
 m.vertices.add(len(pts));m.vertices.foreach_set('co',pts.ravel());m.loops.add(len(loop));m.loops.foreach_set('vertex_index',loop)
 m.polygons.add(count*2);m.polygons.foreach_set('loop_start',starts)
 for a in blade:m.materials.append(a)
 c=np.random.choice([0,1,3,4,5,6,6,7] if reed else [0,0,1,1,2,2,3,4,6,7],count)
 m.polygons.foreach_set('material_index',np.repeat(c,2).astype('i'));m.update(calc_edges=True)
 obj(meadow,m.name,m)
def meadow_batch(count,reed=False):
 if reed:
  a=np.array(candidates)[np.random.randint(0,len(candidates),count)]
  x,y=(a+np.random.normal(0,1.26,a.shape)).T
 else:
  x=np.random.uniform(-81,58,count);y=np.random.uniform(-60,79,count)
 x=np.clip(x,-81.1,58.1);y=np.clip(y,-60.1,79.1)
 edge=dist[np.rint(79.5-y).astype(int),np.rint(x+81.5).astype(int)]
 patches=.43+.26*np.sin(.59*x+.28*y)+.21*np.cos(.38*x-.59*y)+.13*np.sin(1.76*x+1.2*y)
 yard=((x/26)**2+((y-9)/25)**2<1.07)|(((x+24)/22)**2+((y+24)/20)**2<.89)
 keep=(wear(x,y)<np.random.rand(count)*.72)&(np.random.rand(count)<(patches+.18)*np.where(yard,.27,1))
 if reed:keep&=(edge<2.5)&(np.abs((x+43.08)*.948+(y-29.47)*.317)>1.44)
 x=x[keep];y=y[keep]
 h=(.09+.29*patches[keep])*np.where(yard[keep],.40,1.)
 if reed:h=.3+.68*patches[keep]
 repeat=10 if reed else 6
 x=x.repeat(repeat)+np.random.normal(0,.086,len(x)*repeat)
 y=y.repeat(repeat)+np.random.normal(0,.086,len(y)*repeat)
 z=np.array([height(a,bv) for a,bv in zip(x,y)])
 h=np.maximum(.05,h).repeat(repeat)*np.random.uniform(.49,1.32,len(x))
 ok=z>(4.29 if reed else 4.5)
 blades(x[ok],y[ok],z[ok],h[ok],reed)
meadow_batch(132000);meadow_batch(12500,True)
print('Meadow complete',flush=True)
# Clumps of standing oat-like seed heads, pale yarrow and meadow yellow.
blooms=collection('25   Seed heads and meadow flowers')
head=[foliage('Oat straw',(.48,.315,.101)),foliage('Ivory flowers',(.81,.747,.55)),foliage('Yellow flowers',(.88,.507,.022)),blade[1]]
def tuft(t):
 vs=[];fs=[];ids=[]
 for j in range(36 if t==0 else 16):
  a=R(0,6.28);r=R(.025,.39)
  x=r*cos(a);y=r*sin(a);z=R(.28,.67) if t==0 else R(.16,.39)
  u=x*1.32+.06;v=y*1.32
  n=len(vs);vs.extend([(x-.006,y,-.09),(x+.006,y+.003,-.09),(u+.003,v,z),(u-.003,v,z)])
  fs.append((n,n+1,n+2,n+3));ids.append(3)
  if t==0:
   n=len(vs);vs.extend([(u,v,z-.02),(u+.02,v+.012,z+.057),(u+.041,v,z+.14),(u+.008,v-.007,z+.065)])
   fs.append((n,n+1,n+2,n+3));ids.append(0)
  else:
   for k in range(6):
    ph=k*1.047;l=R(.019,.035);dx=l*cos(ph);dy=l*sin(ph)
    n=len(vs);vs.extend([(u,v,z),(u+dx*.64+dy*.45,v+dy*.64-dx*.45,z+.009),(u+dx,v+dy,z+.006),(u+dx*.64-dy*.45,v+dy*.64+dx*.45,z+.007)])
    fs.append((n,n+1,n+2,n+3));ids.append(t)
 return mesh(blooms,'Wildflower sprays',vs,fs,head,ids)
tufts=[tuft(t) for t in range(3)]
for cx,cy in [(-49,48),(-53,46),(-44,50),(-61,43),(-59,55),(-55,54),(-70,47),(-41,8),(-29,9),(-34,16),(-26,16),(-25,20),(-24,9),(-10,36),(-28,1),(-16,-5),(-12,-1),(-14,2),(-9,-7),(-5,-12),(6,-17),(-17,-20),(21,19),(0,17),(6,-11),(-39,-20),(30,7)]:
 for j in range(35):
  x,y=cx+random.gauss(0,1.67),cy+random.gauss(0,1.23)
  z=height(x,y)
  if z<4.48 or wear(np.array(x),np.array(y))>.31 or approach(x,y):continue
  t=pick([0,0,0,1,2]);k=R(.56,1.23)
  instance(tufts[t],blooms,'Oats' if not t else 'Meadow flowers',x,y,z-.033,k,k,k,R(0,2*pi))
for ob in tufts:b.data.objects.remove(ob,do_unlink=True)
views=group('05')
ward=next(o for o in views.objects if o.name.startswith('03'))
ward.location=(29,-32,53);ward.rotation_euler=(V((2,9,10))-ward.location).to_track_quat('-Z','Y').to_euler()
ward.data.lens=39.5
def camera(name,pos,target,lens):
 cam=obj(views,name,b.data.cameras.new(name));cam.location=pos;cam.rotation_euler=(V(target)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=lens;return cam
camera('07  /  Waterline',(-51.7,47.8,5.57),(-23,12,9.15),32)
camera('08  /  Across the bend',(-64,31,6.3),(-13,7,10.6),36)
s.camera=next(o for o in views.objects if o.name.startswith('02'))
for screen in b.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':a.spaces.active.camera=s.camera
s.render.filepath='//Crossing.png'
s['Scope']='Phase 03 | Environment, 140 m site. Static surface preview. Later court hidden.'
s.cycles.samples=7;s.cycles.max_bounces=3;s.cycles.transmission_bounces=2;s.cycles.glossy_bounces=2
s.cycles.sample_clamp_indirect=3
s.render.resolution_x=1440;s.render.resolution_y=954;s.render.resolution_percentage=100
s.view_settings.exposure=.22
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Ewenny-1280.blend'),compress=True)
