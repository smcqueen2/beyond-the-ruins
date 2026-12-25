"""Blender 5.3. Run after prepare-guard.mjs --residents from the viewer folder."""
import os
import sys
import bpy

sys.path.insert(0, os.path.dirname(__file__))
from drapery import sleeve, kerchief, gown, grip, hood as cowl, cape, fold_apron
from tailoring import V, rings, limb, obj, head
from finery import shade_layers, fastener, girdle, pipe


def resident(name, coat, hood, trim, skin, dy, dz):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    carrier = name == 'carrier'
    belt, hide, hose = '412c22', '654637', '5b5042'
    joints = {}

    def bind(joint):
        """Collect the vertices just sewn into this part of the garment."""
        start = sum(len(ids) for ids in joints.values())
        joints.setdefault(joint, []).extend(range(start, len(V)))

    for sign, side in [(-1, 'L'), (1, 'R')]:
        x = sign*.108
        rings([(0,.063,.135,x,.052),(.022,.066,.139,x,.052)],belt,0,16)
        rings([(.018,.064,.138,x,.052),(.061,.063,.128,x,.05),
               (.098,.059,.094,x,.021),(.143,.064,.069,x,0),
               (.175,.069,.068,x,0)],hide,.003,16)
        rings([(.156,.076,.081,x,0),(.18,.076,.083,x,0),
               (.19,.069,.077,x,0)],hide,.002,20)
        bind('Boot'+side)
        rings([(.106,.051,.056,x,0),(.28,.067,.074,x,0),
               (.375,.069,.072,x,0),(.46,.067,.074,x,.005)],hose,.003,16)
        bind('Calf'+side)
        rings([(.385,.055,.056,x,.01),(.425,.074,.08,x,.01),
               (.593,.087,.093,x,0),(.86,.103,.108,x,0)],hose,.004,16)
        bind('Thigh'+side)

        x = sign*.207
        sleeve(x,coat,trim)
        bind('Upper'+side)
        bind('Lower'+side)
        if carrier:
            grip(x,sign,skin)
            bind('Hand'+side)
            continue
        rings([(.724,.038,.028,x,.017),(.76,.044,.034,x,.009),
               (.817,.033,.031,x,0),(.844,.032,.031,x,0)],skin,0,12)
        for i in range(4):
            u = x+(i-1.5)*.018
            limb((u,.74,.014),(u,.687+abs(i-1.5)*.009,.039),.012,.009,skin,8)
        limb((x-sign*.03,.784,.016),(x-sign*.052,.733,.046),.016,.012,skin,9)
        bind('Hand'+side)

    # More ease at the hem than the waist. The apron follows the knees on descent.
    if carrier:
        panel=gown(coat,trim)
    else:
        y = .55 if name == 'walker' else .51
        rings([(y,.292,.261,0,0),(y+.028,.289,.254,0,0)],trim,.018,48)
        rings([(y+.022,.283,.247,0,0),(.68,.257,.207,0,0),(.83,.213,.166,0,0),
               (.917,.194,.15,0,0,.7),(.976,.176,.132,0,0,.48),
               (1.045,.177,.134,0,0,.38)],coat,.018,48)
    bind('Skirt')
    joints['Hem'] = []
    rings([(.959,.199,.16,0,0),(1.033,.201,.163,0,0)],belt,.002,24)
    girdle(.201,.164,.997)
    for y in (.967,1.023):
        limb((-.037,y,.169),(.037,y,.169),.005,.005,'b99058',8)
    for x in (-.034,.034):
        limb((x,.967,.169),(x,1.023,.169),.005,.005,'b99058',8)
    if not carrier:
        rings([(.807,.052,.045,-.19,.112),(.858,.081,.052,-.19,.11),
               (.935,.073,.039,-.185,.11),(.994,.041,.019,-.155,.095)],hide,.006,16)
        rings([(.913,.077,.043,-.185,.11),(.95,.069,.042,-.18,.106)],belt,0,16)
        fastener(-.182,.918,.157,.013)
    bind('Belt')

    rings([(.971,.145,.095,0,0),(1.024,.171,.124,0,0),
           (1.052,.193,.146,0,0),(1.066,.201,.155,0,0),(1.094,.193,.145,0,0),
           (1.115,.2,.15,0,0),(1.19,.192,.144,0,0,.65),(1.342,.228,.146,0,0,.5),
           (1.397,.236,.124,0,0,.55),(1.457,.147,.105,0,0)],coat,.015,44)
    if carrier:
        rings([(1.413,.145,.109,0,0),(1.45,.125,.102,0,0),
               (1.484,.109,.101,0,0),(1.504,.108,.1,0,0)],coat,.004,32)
        rings([(1.475,.114,.106,0,0),(1.492,.113,.105,0,0)],trim,.003,32)
        for i in range(4):
            y=1.28+i*.027
            for sign in [-1,1]:
                pipe([(-.026*sign,y,.151),(0,y+.013,.158),(.026*sign,y+.027,.151)],.003,trim)
    else:
        cape(hood,name)
        fastener(.025,1.374,.20)
    bind('Torso')

    if carrier:
        # The folded linen at the neck turns with the head. Its flared
        # lower edge overlaps the neckline even with the torso inclined.
        rings([(1.42,.154,.14,0,0),(1.432,.161,.146,0,0),
               (1.448,.14,.134,0,0),(1.469,.152,.143,0,0),
               (1.487,.126,.119,0,0),(1.505,.134,.13,0,0),
               (1.519,.127,.113,0,0),(1.539,.116,.112,0,0),
               (1.559,.091,.09,0,0)],'dfcfb2',.012,40)
        kerchief()
    else:
        cowl(hood,name)
    bind('Head')
    body = obj('Garment')
    if carrier:
        fold_apron(body,panel)
    # Independent bones in actor space. Each is driven by the same world-space
    # targets as the small figure, including terrain contact and the basket.
    arm = bpy.data.armatures.new('Pose')
    rig = bpy.data.objects.new('Rig',arm)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for key in joints:
        bone = arm.edit_bones.new(key)
        bone.head = (0,0,0)
        bone.tail = (0,0,.1)
    bpy.ops.object.mode_set(mode='OBJECT')
    for key, ids in joints.items():
        group = body.vertex_groups.new(name=key)
        group.add(ids,1.0,'REPLACE')
    for side in ['L','R']:
        # Keep the sole planted while the boot opening follows the shin.
        for i in joints['Boot'+side]:
            blend = min(1,max(0,(body.data.vertices[i].co.z-.08)/.082))
            body.vertex_groups['Boot'+side].add([i],1-blend,'REPLACE')
            body.vertex_groups['Calf'+side].add([i],blend,'REPLACE')
        for i in joints['Upper'+side]:
            blend = min(1,max(0,(1.15-body.data.vertices[i].co.z)/.12))
            body.vertex_groups['Upper'+side].add([i],1-blend,'REPLACE')
            body.vertex_groups['Lower'+side].add([i],blend,'REPLACE')
    for i in joints['Skirt']:
        depth = min(1, max(0, (.925-body.data.vertices[i].co.z)/(.21 if carrier else .345)))
        body.vertex_groups['Hem'].add([i],depth,'REPLACE')
        body.vertex_groups['Skirt'].add([i],1-depth,'REPLACE')
    body.parent = rig
    body.modifiers.new('Pose','ARMATURE').object = rig
    head(name,dy,dz)
    shade_layers()
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/'+name+'.glb'),
        export_format='GLB',export_attributes=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_morph_normal=False,export_try_sparse_sk=True,
        export_active_vertex_color_when_no_material=True,export_animations=False)


resident('walker','884633','435563','c59762','b7805e',0,0)
resident('carrier','405f55','c9bc9c','a07643','bf8662',.079,.081)
resident('shepherd','916c3f','484c40','b49762','bf8662',.002,.008)
