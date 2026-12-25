"""Blender 5.3, run from threejs after the private bind-pose export. Metres."""
import bpy
import os
import sys
from mathutils import Vector

sys.path.insert(0, os.path.dirname(__file__))
from drapery import hood as cowl, cape
from finery import mail, girdle, helm, shade_layers
from tailoring import V, F, vertex, rings, limb, obj, head
from math import cos, sin, pi


def curled_finger(i):
    # A continuous curved mesh avoids visible end caps between knuckles.
    y = 1.191 + i*.020
    for j in range(14):
        t = j/13
        angle = -1.92 + (3.48-.09*abs(2-i))*t
        r = (.0108-.0016*t+.001*sin(4*pi*t))*(.32 if j==13 else .77 if j==12 else 1)
        for k in range(10):
            a = k*2*pi/10
            radius = .031+.003*cos(3*angle)+r*cos(a)
            vertex((.319+radius*sin(angle),y+r*sin(a)-.005*t+.002*sin(3*angle+i),
                    .313+radius*cos(angle)),skin,.92+.07*cos(a))
            if j:
                n = len(V)-1
                m = n+1 if k<9 else n-9
                F.append([n-10,m-10,m,n])
    F.append(list(range(len(V)-10,len(V))))

bpy.ops.wm.read_factory_settings(use_empty=True)
russet, hem, hood, hose = '85442b', 'a86540', '535542', '57463a'
belt, boot, brass, skin = '39261c', '533526', 'ad854f', 'b37b58'


parts={}
def mark(name):
    start=sum(len(ids) for ids in parts.values())
    parts[name]=range(start,len(V))

for sign in [-1, 1]:
    side='L' if sign<0 else 'R'
    x, z = sign*.108, 0
    rings([(.09,.055,.054,x,z),(.21,.058,.056,x,z),(.34,.073,.074,x,z),
           (.41,.069,.071,x,z),(.445,.072,.074,x,z),
           (.48,.065,.065,x,z),(.79,.102,.095,x*.86,0)],hose,.003)
    mark('Thigh'+side)
    mark('Calf'+side)
    rings([(0,.066,.143,x,z+.06),(.018,.069,.145,x,z+.06),(.027,.068,.14,x,z+.06)],belt)
    rings([(.02,.067,.143,x,z+.06),(.062,.068,.14,x,z+.06),(.094,.062,.098,x,z+.026),
           (.136,.061,.065,x,z),(.177,.067,.068,x,z),(.2,.063,.059,x,z)],boot,.004)
    rings([(.185,.067,.068,x,z),(.201,.069,.071,x,z)],belt)
    mark('Boot'+side)
    shoulder = (sign*.177,1.397,0)
    elbow = (sign*.248,1.102,.025)
    wrist = (.308,1.20,.258) if sign==1 else (-.232,.869,.10)
    rings([(1.32,.08,.081,sign*.191,0),(1.381,.084,.088,sign*.182,0),
           (1.421,.05,.06,sign*.173,0)],mail,.004,20)
    rings([(1.033,.029,.041,sign*.248,.025),(1.093,.075,.077,sign*.248,.025),
           (1.132,.065,.074,sign*.244,.018)],mail,.004,20)
    limb(shoulder,elbow,.092,.071,mail,24)
    # A leather tie gathers the sleeve below the shoulder.
    a,b=Vector(shoulder),Vector(elbow)
    limb(a.lerp(b,.37),a.lerp(b,.45),.089,.087,belt,24)
    limb(a.lerp(b,.38),a.lerp(b,.395),.09,.09,brass,24)
    mark('Arm'+side)
    if sign<0:
        # A rounded elbow overlaps both sleeves through flexion.
        rings([(1.04,.025,.031,-.248,.025),(1.062,.054,.056,-.248,.025),
               (1.10,.071,.073,-.248,.025),(1.137,.051,.054,-.248,.025),
               (1.161,.029,.033,-.248,.025)],mail,.002,18)
    limb(elbow,wrist,.074,.049,mail,24)
    # Leather over the mail follows the changing radius of each forearm.
    start=Vector(wrist)
    axis=Vector(elbow)-start
    def cuff(a,b,extra,dye):
        limb(start+a*axis,start+b*axis,.052+.026*a+extra,.052+.026*b+extra,dye,20)
    cuff(.025,.718,.001,boot)
    for t in (.086,.592):
        cuff(t-.042,t+.042,.004,belt)
        cuff(t+.036,t+.052,.005,brass)
        u=axis.cross(Vector((0,1,0))).normalized()
        v=axis.normalized().cross(u)
        for i in range(7):
            a=2*pi*i/7
            out=cos(a)*u+sin(a)*v
            p=start+axis*t+(.056+.026*t)*out
            limb(p-.001*out,p+.003*out,.0039,.003,brass,6)
    if sign==1:
        mark('ForearmR')
        limb(wrist,(.288,1.222,.304),.037,.026,skin)
    else:
        rings([(.785,.035,.019,-.23,.126),(.803,.042,.024,-.23,.12),
               (.824,.04,.027,-.231,.114),(.86,.033,.031,-.232,.104),
               (.887,.032,.03,-.233,.099)],skin,0,16)
    for i in range(4):
        if sign==1:
            curled_finger(i)
        else:
            u = -.258+i*.018
            end = [.744,.726,.721,.729][i]
            rings([(end,.004,.004,u+.011,.148),(end+.005,.008,.008,u+.01,.146),
                   (end+.022,.009,.009,u+.003,.137),(.775,.009,.01,u,.129),
                   (.793,.011,.012,u,.122),(.801,.01,.011,u,.12)],skin,0,10)
    limb((.30,1.242,.278),(.35,1.26,.298),.021,.014,skin) if sign==1 else limb(
        (-.201,.822,.115),(-.196,.78,.173),.019,.013,skin)
    mark('ForearmL' if sign<0 else 'HandR')

rings([(.491,.26,.209,0,0),(.54,.262,.208,0,0),(.589,.246,.19,0,0)],mail,.01,48)
# Split both skirts over the underlying mail. Roll the facing into the
# openings and pin the folds into the waist. The lower edge is not level.
panels=[]
for side in (-1,1):
    start=len(V)
    for j,t in enumerate([0,.012,.038,.049,.075,.102,.17,.26,.39,.51,.61,.72,.84,.94,1]):
        for k in range(49):
            a=k*pi/48
            split=.18*max(0,1-t/.59)**1.65
            theta=a+split*cos(a)
            pleat=sin(13*a+1.3*t)+.46*sin(7*a-2*t)+.25*cos(23*a+.3)
            r=(.016*(1-t)+.004)*pleat
            x=side*(.181+.107*(1-t)**1.6+r)*sin(theta)
            z=(.135+.103*(1-t)**1.45+r)*cos(theta)
            y=.54+.474*t+(.012*sin(5*a+side)+.008*pleat)*(1-t)
            if k in (0,48):
                z*=1.016
            dye='d7ac66' if j in (1,3) or (k in (0,48) and t<.59) else russet
            vertex((x,y,z),dye,.87+.128*pleat+.05*sin(4*a)+.07*side*cos(5*a))
            n=len(V)-1
            panels.append((n,side,t,a))
            if j and k:
                face=[n-50,n-49,n,n-1]
                F.append(face if side==1 else face[::-1])
rings([(.98,.185,.141,0,0),(1.031,.181,.14,0,0)],belt,.002)
girdle(.184,.142,1.005)
for y in (.988,1.022):
    limb((-.033,y,.146),(.033,y,.146),.006,.006,brass)
for x in (-.031,.031):
    limb((x,.988,.146),(x,1.022,.146),.006,.006,brass)
limb((-.064,.993,.143),(-.107,.736,.176),.018,.016,boot)
rings([(.807,.056,.035,-.17,.13),(.869,.084,.055,-.17,.13),
       (.936,.072,.04,-.17,.13),(.995,.039,.019,-.15,.112)],boot,.008)
mark('Belt')
mark('Hem')
body=obj('Watchman')
body.shape_key_add(name='Basis')
for side,key in [(-1,'LeftStep'),(1,'RightStep')]:
    shape=body.shape_key_add(name=key,from_mix=False)
    for i,s,t,a in panels:
        if s!=side:
            continue
        fall=(1-t)**2
        front=max(0,cos(a))**2
        shape.data[i].co.x+=side*fall*(.033*front+.009*sin(a))
        shape.data[i].co.y-=fall*.056*front
        shape.data[i].co.z+=fall*(.065*front+.009*sin(4*a))
# Signed travelling folds with a pinned waistband.
for side,key in [(-1,'LeftFold'),(1,'RightFold')]:
    shape=body.shape_key_add(name=key,from_mix=False)
    for i,s,t,a in panels:
        if s!=side:
            continue
        ripple=sin(5*a+4*t)+.38*cos(9*a-3*t)
        f=(1-t)**1.7
        shape.data[i].co.x+=side*f*.019*ripple*sin(a)
        shape.data[i].co.y-=f*(.016*ripple*cos(a)+.022*sin(a))
        shape.data[i].co.z+=f*.018*sin(4*a+3*t)
arm=bpy.data.armatures.new('Guard pose')
rig=bpy.data.objects.new('Rig',arm)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
for name in parts:
    bone=arm.edit_bones.new(name)
    bone.head=(0,0,0)
    bone.tail=(0,0,.1)
bpy.ops.object.mode_set(mode='OBJECT')
groups={name:body.vertex_groups.new(name=name) for name in parts}
for name,ids in parts.items():
    for i in ids:
        y=body.data.vertices[i].co.z
        other,weight=None,0
        if name.startswith('Thigh'):
            other,weight='Calf'+name[-1],(.49-y)/.115
        if name.startswith('Boot'):
            other,weight='Calf'+name[-1],(y-.105)/.105
        if name=='Belt':
            other,weight='Hem',(.89-y)/.36
        weight=max(0,min(1,weight))
        if weight<1:
            groups[name].add([i],1-weight,'REPLACE')
        if weight:
            groups[other].add([i],weight,'REPLACE')
body.parent=rig
body.modifiers.new('Pose','ARMATURE').object=rig
# Draped upper tabard. Shallow diagonal gathers become denser near the belt.
for j in range(24):
    u=j/23
    for k in range(64):
        a=2*pi*k/64
        t=1.014+.437*u
        tuck=sin(67*u+2.8*sin(3*a)+sin(7*a))*.011*(1-u)**4
        fold=.007*sin(12*a+1.4*sin(5*u))+.004*sin(23*a-4*u)
        w=.172+.065*u+.017*sin(pi*u)-.08*max(0,(u-.83)/.17)
        d=.126+.031*sin(pi*u)+.009*sin(pi*min(1,u*6))
        r=fold+tuck
        vertex(((w+r)*sin(a),t+.005*sin(4*a+5*u),(d+r)*cos(a)),russet,.93+7*r)
        n=len(V)-1
        if j:
            m=n+1 if k<63 else n-63
            F.append([n-64,m-64,m,n])
cape(mail,'guard')
obj('Mantle',1.04)
cowl(mail,'guard')
helm()
obj('Cowl',1.51)

# Only the face and neck from the bound Microsoft head. Omit the modern
# body, hair cards, animations and concealed back of the scalp.
head('head',fit='work/head-fit.json')
shade_layers()
bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/watchman.glb'),export_format='GLB',export_attributes=True,
                          export_morph_normal=False,export_try_sparse_sk=True,
                          export_vertex_color='ACTIVE',export_all_vertex_colors=True,
                          export_active_vertex_color_when_no_material=True,export_animations=False)
