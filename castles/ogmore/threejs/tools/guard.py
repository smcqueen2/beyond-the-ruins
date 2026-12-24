"""Blender 5.3, run from threejs after the private bind-pose export. Metres."""
import bpy
import json
import os
import math
from math import pi, sin, cos
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
V, F, C = [], [], []
russet, hem, hood, hose = '85442b', 'a86540', '535542', '57463a'
belt, boot, brass, skin = '39261c', '533526', 'ad854f', 'b37b58'


def vertex(p, color, tone=1):
    x, y, z = p
    V.append((x, -z, y))
    C.append([tone*(int(color[i:i+2], 16)/255)**2.2 for i in (0, 2, 4)]+[1])


def rings(rows, color, pleat=0, count=32, gap=0):
    # Height, half width and depth, centre offsets, optional fold amplitude.
    for j, (y, w, d, x, z, *strength) in enumerate(rows):
        start = len(V)
        for k in range(count):
            a = pi/2+gap+(2*pi-2*gap)*k/(count-1 if gap else count)
            fold = .55*sin(9*a+y)+.22*sin(16*a-y*2)+.23*sin(5*a+y)
            r = pleat*(strength or [1])[0]
            vertex((x+(w+r*fold)*cos(a), y+r*.28*sin(6*a), z+(d+r*fold)*sin(a)),
                   color, .92+r*5*fold+.046*sin(7*a+3*j))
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
        col = mesh.color_attributes.new(name='Dye', type='FLOAT_COLOR', domain='POINT')
        for c, rgb in zip(col.data, C):
            c.color=rgb
    V.clear()
    F.clear()
    C.clear()
    return part


for sign in [-1, 1]:
    x, z = sign*.13, sign*.05
    rings([(.09,.055,.054,x,z),(.21,.058,.056,x,z),(.34,.073,.074,x,z),
           (.48,.065,.065,x,z),(.79,.102,.095,x*.73,0)],hose,.003)
    rings([(0,.066,.143,x,z+.06),(.018,.069,.145,x,z+.06),(.027,.068,.14,x,z+.06)],belt)
    rings([(.02,.067,.143,x,z+.06),(.062,.068,.14,x,z+.06),(.094,.062,.098,x,z+.026),
           (.136,.061,.065,x,z),(.177,.067,.068,x,z),(.2,.063,.059,x,z)],boot,.004)
    rings([(.185,.067,.068,x,z),(.201,.069,.071,x,z)],belt)
    shoulder = (sign*.177,1.397,0)
    elbow = (sign*.248,1.102,.025)
    wrist = (.308,1.20,.258) if sign==1 else (-.232,.869,.10)
    rings([(1.32,.086,.085,sign*.191,0),(1.398,.093,.094,sign*.184,0),
           (1.453,.04,.06,sign*.172,0)],russet,.006,20)
    rings([(1.033,.029,.041,sign*.248,.025),(1.093,.075,.077,sign*.248,.025),
           (1.132,.065,.074,sign*.244,.018)],russet,.004,20)
    limb(shoulder,elbow,.092,.071,russet)
    limb(elbow,wrist,.074,.049,russet)
    tip = Vector(wrist)+(Vector(wrist)-Vector(elbow)).normalized()*.085
    limb(Vector(wrist).lerp(Vector(elbow),.14),wrist,.055,.054,hem)
    limb(wrist,tip,.042,.045,skin)
    for i in range(4):
        u = .319+(i-1.5)*.019
        if sign==1:
            limb((.286,1.19+i*.021,.322),(.352,1.19+i*.021,.326),.013,.012,skin,9)
        else:
            limb((-.254+i*.017,.8,.124),(-.246+i*.017,.738,.16),.013,.01,skin,9)
    limb((.30,1.242,.283),(.35,1.26,.31),.021,.014,skin) if sign==1 else limb(
        (-.201,.822,.115),(-.196,.78,.173),.019,.013,skin)

rings([(.538,.268,.208,0,0),(.571,.264,.205,0,0)],hem,.019,48)
rings([(.562,.267,.21,0,0),(.66,.25,.192,0,0),(.82,.214,.168,0,0),
       (.931,.198,.149,0,0),(.995,.17,.129,0,0,.35),(1.04,.173,.124,0,0,.3),
       (1.074,.198,.151,0,0),(1.12,.19,.145,0,0)],russet,.019,48)
rings([(.98,.185,.141,0,0),(1.031,.181,.14,0,0)],belt,.002)
for y in (.988,1.022):
    limb((-.033,y,.146),(.033,y,.146),.006,.006,brass)
for x in (-.031,.031):
    limb((x,.988,.146),(x,1.022,.146),.006,.006,brass)
limb((-.064,.993,.143),(-.107,.736,.176),.018,.016,boot)
rings([(.807,.056,.035,-.17,.13),(.869,.084,.055,-.17,.13),
       (.936,.072,.04,-.17,.13),(.995,.039,.019,-.15,.112)],boot,.008)
obj('Watchman')
rings([(1.04,.169,.126,0,0),(1.084,.2,.152,0,0),(1.18,.195,.146,0,0),
       (1.32,.225,.147,0,0),(1.39,.244,.132,0,0),(1.451,.153,.119,0,0)],russet,.009,48)
rings([(1.293,.273,.184,0,-.015),(1.31,.273,.185,0,-.015),
       (1.397,.254,.169,0,0),(1.455,.19,.153,0,0),(1.52,.136,.132,0,0)],hood,.014,48)
rings([(1.414,.174,.142,0,0),(1.45,.184,.164,0,0),
       (1.489,.142,.15,0,0),(1.51,.153,.15,0,0),(1.535,.132,.124,0,0)],hood,.011)
obj('Mantle',1.04)
rings([(1.463,.151,.162,0,-.02),(1.54,.135,.17,0,-.017),(1.64,.127,.18,0,0),
       (1.735,.13,.176,0,.005),(1.803,.108,.14,0,.009)],hood,.008,40,.70)
rings([(1.766,.134,.162,0,.01),(1.816,.112,.142,0,0),
       (1.854,.063,.101,0,-.03),(1.864,.013,.055,0,-.062)],hood,.007)
obj('Cowl',1.51)

# Only the face and neck from the bound Microsoft head. Omit the modern
# body, hair cards, morph streams, animations and concealed back of the scalp.
source=json.load(open('work/head.json'))
indices=source['idx']
mapping={}
for i in range(0,len(indices),3):
    tri=indices[i:i+3]
    if all(source['pos'][k][2]<-.039 or source['pos'][k][1]<1.46 for k in tri):
        continue
    for k in tri:
        if k not in mapping:
            mapping[k]=len(V)
            x,y,z=source['pos'][k]
            V.append((x,-z,y))
    F.append([mapping[k] for k in tri])
face=obj('Face',1.51)
uv=face.data.uv_layers.new()
keys=list(mapping)
for loop in face.data.loops:
    u,v=source['uv'][keys[loop.vertex_index]]
    uv.data[loop.index].uv=(u,1-v)
material=bpy.data.materials.new('Rocketbox head')
material.use_nodes=True
tree=material.node_tree
image=tree.nodes.new('ShaderNodeTexImage')
image.image=bpy.data.images.load(os.path.abspath('work/head.jpg'))
shader=tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.84
tree.links.new(image.outputs[0],shader.inputs['Base Color'])
face.data.materials.append(material)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/watchman.glb'),export_format='GLB',
                          export_vertex_color='ACTIVE',export_all_vertex_colors=True,
                          export_active_vertex_color_when_no_material=True,export_animations=False)
