"""Shared Blender geometry in three.js coordinates, metres above the soles."""
import bpy
import os
import json
from math import pi, sin, cos
from mathutils import Vector

V, F, C = [], [], []
surface = []
# This channel is independent of the baked dye and its fold shadows.
material_id = {key:kind for kind,keys in enumerate([
    (), ('dfcfb2','e6d8bc','d9caad','dcc7a1','ae885b'),
    ('412c22','654637','39261c','533526'), ('b99058','ad854f'),
    ('b7805e','bf8662','a87151','b37b58'),
    ('646667',), ('83898b','b6b6a9','484b4c')
]) for key in keys}


def vertex(p, color, tone=1):
    x, y, z = p
    surface.append(material_id.get(color,0))
    V.append((x, -z, y))
    C.append([tone*(int(color[i:i+2], 16)/255)**2.2 for i in (0, 2, 4)]+[1])


def rings(rows, color, pleat=0, count=32, gap=0):
    # Height, half width and depth, centre offsets, optional fold amplitude.
    for j, (y, w, d, x, z, *strength) in enumerate(rows):
        start = len(V)
        for k in range(count):
            a = pi/2+gap+(2*pi-2*gap)*k/(count-1 if gap else count)
            # Offset the gathering from one seam to the next. Crease
            # valleys are narrower than the exposed ridges.
            phase=9*a+1.2*y+.53*sin(3*a+4*y)+.25*sin(5*a-6*y)
            fold=.56*sin(phase)+.2*cos(2*phase)+.28*sin(5*a+y)+.17*sin(15*a-4*y)
            r = pleat*(strength or [1])[0]
            vertex((x+(w+r*fold)*cos(a), y+r*.28*sin(6*a), z+(d+r*fold)*sin(a)),
                   color, .93+r*9*fold+.048*sin(7*a+3*j))
            if j and (k<count-1 or not gap):
                u, v = start+k, start+(k+1) % count
                F.append([u-count, u, v, v-count])
    if not gap:
        F.append(list(range(start, start+count))[::-1])
        first = start-(len(rows)-1)*count
        F.append(list(range(first, first+count)))


def limb(a, b, r, s, color, count=14):
    axis = (Vector(b)-Vector(a)).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    for p, radius in [(a, r), (b, s)]:
        start = len(V)
        for i in range(count):
            angle = i*2*pi/count
            vertex(Vector(p)+radius*(cos(angle)*u+sin(angle)*v), color, .91+.09*sin(3*angle))
            if p == b:
                k, l = start+i, start+(i+1) % count
                F.append([k-count, l-count, l, k])
    F.extend([list(range(start, start+count)), list(range(start-count, start))[::-1]])


def obj(name, pivot=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x,y,z-pivot) for x,y,z in V], [], F)
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = len(p.vertices) <= 4
    part = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(part)
    part.location.z = pivot
    if C:
        channel = mesh.attributes.new(name='_surface',type='FLOAT',domain='POINT')
        for a,kind in zip(channel.data,surface):
            a.value=kind
        surface.clear()
        col = mesh.color_attributes.new(name='Dye', type='FLOAT_COLOR', domain='POINT')
        for c, rgb in zip(col.data, C):
            c.color=rgb
    V.clear()
    F.clear()
    C.clear()
    return part


def head(name, dy=0, dz=0, fit=None):
    """Fit a bound Rocketbox face inside a hood, retaining its original UVs."""
    source=json.load(open('work/'+name+'.json'))
    if fit:
        source['pos']=json.load(open(fit))
    indices=source['idx']
    mapping={}
    for i in range(0,len(indices),3):
        tri=indices[i:i+3]
        if all(source['pos'][k][2]+dz<-.039 or source['pos'][k][1]+dy<1.46 for k in tri):
            continue
        for k in tri:
            if k not in mapping:
                mapping[k]=len(V)
                x,y,z=source['pos'][k]
                V.append((x,-z-dz,y+dy))
        F.append([mapping[k] for k in tri])
    face=obj('Face',1.51)
    face.shape_key_add(name='Basis')
    controls=json.load(open('work/'+name+'-motion.json'))
    if fit:
        controls.update(json.load(open('work/head-profiles.json')))
    for label, changes in controls.items():
        key = face.shape_key_add(name=label,from_mix=False)
        for i,(x,y,z) in changes.items():
            if int(i) in mapping:
                key.data[mapping[int(i)]].co += Vector((x,-z,y))
    uv=face.data.uv_layers.new()
    keys=list(mapping)
    for loop in face.data.loops:
        u,v=source['uv'][keys[loop.vertex_index]]
        uv.data[loop.index].uv=(u,1-v)
    material=bpy.data.materials.new('Rocketbox head')
    material.use_nodes=True
    tree=material.node_tree
    image=tree.nodes.new('ShaderNodeTexImage')
    image.image=bpy.data.images.load(os.path.abspath('work/'+name+'.jpg'))
    shader=tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.84
    tree.links.new(image.outputs[0],shader.inputs['Base Color'])
    def detail(suffix):
        tex = tree.nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(os.path.abspath('work/'+name+'-'+suffix+'.jpg'))
        tex.image.colorspace_settings.name='Non-Color'
        return tex.outputs[0]
    normal = tree.nodes.new('ShaderNodeNormalMap')
    normal.inputs['Strength'].default_value=.78
    tree.links.new(detail('normal'),normal.inputs['Color'])
    tree.links.new(normal.outputs['Normal'],shader.inputs['Normal'])
    channels = tree.nodes.new('ShaderNodeSeparateColor')
    tree.links.new(detail('rough'),channels.inputs[0])
    tree.links.new(channels.outputs[1],shader.inputs['Roughness'])
    face.data.materials.append(material)
