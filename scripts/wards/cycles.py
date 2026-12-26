"""Blender background worker. Input uses the buffers exported from the viewer."""
import bpy as b
import numpy as np
from mathutils import Vector
from pathlib import Path
import sys, json, time

base = Path(sys.argv[sys.argv.index('--')+1])
info = json.loads(base.with_suffix('.json').read_bytes())
lights = json.loads(Path('castles/ogmore/threejs/src/rig.json').read_bytes())['lights']
n, f = info['vertices'], info['faces']
w, h = info['width'], info['height']
start = time.perf_counter()
with base.with_suffix('.mesh').open('rb') as stream:
    position = np.fromfile(stream, '<f4', n*3).reshape(-1, 3)
    tris = np.fromfile(stream, '<u4', f*3).reshape(-1, 3)
    ids = np.fromfile(stream, 'u1', f)
    uv = np.fromfile(stream, '<f4', n*2).reshape(-1, 2)
assert np.isfinite(position).all() and np.isfinite(uv).all() and tris.max() < n
xyz = position[:, [0, 2, 1]].copy()
xyz[:, 1] *= -1
b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
s.render.engine = 'CYCLES'
s.cycles.device = 'CPU'
s.render.threads_mode = 'FIXED'
s.render.threads = 5
s.cycles.samples = info.get('samples', 8)
s.cycles.max_bounces = s.cycles.diffuse_bounces = 2
s.cycles.use_adaptive_sampling = False
s.cycles.use_denoising = False
s.cycles.seed = 129
s.render.use_persistent_data = True
image = b.data.images.new('Irradiance',w,h,alpha=True,float_buffer=True)
image.colorspace_settings.name = 'Non-Color'
# Proxy albedos in the same linear colour space and material order as Ogmore.
colors = [(.25,.225,.19),(.49,.405,.31),(.075,.085,.10),(.175,.09,.042),(.089,.046,.023),(.03,.028,.026),(.29,.17,.055),(.59,.49,.38),(.011,.009,.007),(.36,.021,.018),(.58,.43,.21),(.38,.2,.095),(.32,.305,.255),(.42,.36,.268),(.29,.27,.251),(.14,.132,.114),(.19,.114,.066),(.092,.062,.038),(.036,.026,.017),(.079,.063,.051),(.212,.186,.14),(.225,.206,.18),(.29,.263,.22),(.135,.125,.058)]
mats = []
for j,c in enumerate(colors):
    mat = b.data.materials.new('albedo '+str(j))
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    diff = tree.nodes.new('ShaderNodeBsdfDiffuse')
    diff.inputs['Color'].default_value = (*c,1)
    out = tree.nodes.new('ShaderNodeOutputMaterial')
    tree.links.new(diff.outputs[0],out.inputs[0])
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = image
    tree.nodes.active = tex
    mats.append(mat)
def geometry(name,mask,receiver):
    idx = tris[mask].ravel()
    mesh = b.data.meshes.new(name)
    mesh.vertices.add(n)
    mesh.vertices.foreach_set('co',xyz.ravel())
    mesh.loops.add(idx.size)
    mesh.loops.foreach_set('vertex_index',idx.astype('i'))
    mesh.polygons.add(idx.size//3)
    mesh.polygons.foreach_set('loop_start',np.arange(0,idx.size,3,dtype='i'))
    for m in mats:
        mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index',ids[mask].astype('i'))
    mesh.update()
    if receiver:
        layer=mesh.uv_layers.new(name='bakeUV')
        layer.data.foreach_set('uv',uv[idx].ravel())
    ob = b.data.objects.new(name,mesh)
    s.collection.objects.link(ob)
    ob.select_set(receiver)
    return ob
visible = uv[tris[:,0],0] > 0
geometry('Occluders',~visible,False)
obj = geometry('Receivers',visible,True)
b.context.view_layer.objects.active = obj
sky = (.36,.426,.526)
world = s.world = b.data.worlds.new('Sky')
world.use_nodes = True
bg = world.node_tree.nodes.get('Background')
bg.inputs[0].default_value = (*sky,1)
light = b.data.lights.new('Sun','SUN')
light.angle = .009
sun = b.data.objects.new('Sun',light)
s.collection.objects.link(sun)
def bake(name,kinds,width,height,margin):
    b.context.view_layer.update()
    res = b.ops.object.bake(type='DIFFUSE',pass_filter=kinds,margin=margin,margin_type='EXTEND',use_clear=True)
    assert 'FINISHED' in res
    pixels=np.empty(width*height*4,dtype='f')
    image.pixels.foreach_get(pixels)
    pixels=pixels.reshape(height,width,4)[:,:,:3]
    assert np.isfinite(pixels).all()
    print('Energy',name,round(time.perf_counter()-start,2),float(pixels.mean()),float(pixels.max()),flush=True)
    return np.maximum(pixels,0)
light.energy = 0
diffuse = bake('sky',{'DIRECT','INDIRECT'},w,h,2)
assert diffuse.max() > .1
np.rint(255*np.sqrt(np.minimum(1,diffuse/.78))).astype('u1').tofile(base.with_suffix('.sky'))
del diffuse
bg.inputs[1].default_value=0
image.scale(w//2,h//2)
solar = np.zeros((h//2,w//2,3),dtype='u1')
for i,(_,direction,rgb,power,*_) in enumerate(lights[:3]):
    sun.rotation_euler=(-Vector(direction)).to_track_quat('-Z','Y').to_euler()
    light.color=[(((rgb>>k&255)/255+.055)/1.055)**2.4 for k in [16,8,0]]
    light.energy=power
    result=bake('sun'+str(i),{'INDIRECT'},w//2,h//2,1)
    lum=result @ np.array([.2126,.7152,.0722],dtype='f')
    solar[:,:,i]=np.rint(255*np.sqrt(np.minimum(1,lum/1.5))).astype('u1')
    assert solar[:,:,i].max()>0
solar.tofile(base.with_suffix('.sun'))
base.with_suffix('.result').write_text(json.dumps(dict(blender=b.app.version_string,
    samples=s.cycles.samples, bounces=2, receivers=int(visible.sum()), engine='Cycles',seconds=round(time.perf_counter()-start,2))))
print('Finished',base.name,round(time.perf_counter()-start,2),flush=True)
