"""Dress details in actor space. One colour and surface tag per sewn piece."""
from math import pi, sin, cos, sqrt
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from tailoring import V, F, rings, limb, vertex

iron, edge, mail, brass, hide = '83898b','b6b6a9','646667','b99058','654637'


def pipe(points, radius, dye, closed=False, sides=6):
    """Sweep a cord with a transported frame, keeping the joins continuous."""
    points = list(map(Vector,points))
    if closed:
        points.append(points[0])
    u = (points[1]-points[0]).orthogonal().normalized()
    for j,p in enumerate(points):
        axis = (points[min(len(points)-1,j+1)]-points[max(0,j-1)]).normalized()
        u = (u-axis*u.dot(axis)).normalized()
        v = axis.cross(u)
        for k in range(sides):
            a = 2*pi*k/sides
            vertex(p+radius*(u*cos(a)+v*sin(a)),dye,.93+.07*sin(a))
            if j:
                i = len(V)-1
                m = i+1 if k<sides-1 else i+1-sides
                F.append([i-sides,m-sides,m,i])


def fastener(x,y,z,r=.024):
    circle = [(x+r*cos(k*pi/10),y+r*sin(k*pi/10),z) for k in range(20)]
    pipe(circle,.0036,brass,True)
    limb((x-r,y-.003,z+.004),(x+r,y+.004,z+.004),.0026,.0016,brass,7)


def girdle(rx,rz,y):
    # Folded leather edges, paired keepers and a buckle tongue.
    for h in [-.019,.019]:
        pipe([(rx*sin(a*pi/16),y+h,rz*cos(a*pi/16)) for a in range(32)],.0024,hide,True,5)
    for x in (-.072,.061):
        z = rz*sqrt(1-(x/rx)**2)
        limb((x,y-.026,z),(x,y+.026,z),.007,.007,hide,8)
    limb((-.033,y,rz+.009),(.018,y,rz+.011),.003,.002,brass,8)
    for k in range(9):
        a = .52+k*.235
        for sign in [-1,1]:
            x,z = sign*rx*sin(a),rz*cos(a)
            limb((x*.97,y,z*.97),(x*1.025,y,z*1.025),.0056,.004,brass,7)


def helm():
    # Rolled brim, dished crown and a riveted reinforcing strip.
    rings([(1.724,.198,.222,0,0),(1.731,.2,.224,0,0),
           (1.746,.179,.204,0,0),(1.768,.135,.165,0,0),
           (1.781,.131,.159,0,0),(1.841,.115,.141,0,-.005),
           (1.88,.078,.098,0,-.009),(1.894,.038,.05,0,-.01),
           (1.897,.007,.012,0,-.011)],iron,.0012,44)
    rings([(1.723,.199,.223,0,0),(1.726,.203,.226,0,0),
           (1.731,.202,.226,0,0),(1.734,.199,.223,0,0)],edge,0,44)
    rings([(1.767,.137,.167,0,0),(1.79,.132,.16,0,0)],'484b4c',0,40)
    for i in range(18):
        a = 2*pi*i/18
        x,z = .135*sin(a),.164*cos(a)
        limb((x*.98,1.779,z*.98),(x*1.042,1.779,z*1.042),.005,.003,edge,7)
    for s in [-1,1]:
        pipe([(s*.005,1.79,.16),(s*.005,1.842,.137),(s*.005,1.882,.09),
              (s*.005,1.897,.038),(s*.005,1.9,-.01),(s*.005,1.893,-.067),
              (s*.005,1.878,-.11),(s*.005,1.841,-.148),(s*.005,1.789,-.16)],.005,edge)
    # Eye opening bound with leather.
    for s in [-1,1]:
        pipe([(0,1.52,.159),(s*.052,1.552,.14),(s*.072,1.60,.127),
              (s*.08,1.667,.123),(s*.073,1.714,.133),(s*.064,1.743,.141)],.005,hide)


def shade_layers():
    """Bake short-range occlusion between layers in the authoring pose."""
    bpy.context.view_layer.update()
    pieces = [o for o in bpy.context.scene.objects if o.type=='MESH']
    points,polys=[],[]
    for o in pieces:
        base=len(points)
        points.extend([v.co+o.location for v in o.data.vertices])
        polys.extend([tuple(base+i for i in p.vertices) for p in o.data.polygons])
    tree=BVHTree.FromPolygons(points,polys)
    samples=[]
    for j in range(22):
        phi=2.399963*j
        r=sqrt((j+.5)/22)
        samples.append((cos(phi)*r,sin(phi)*r,sqrt(1-r*r)))
    for o in pieces:
        attr=o.data.color_attributes.get('Dye')
        if not attr:
            continue
        for i,v in enumerate(o.data.vertices):
            n=v.normal
            u=n.orthogonal().normalized()
            w=n.cross(u)
            origin=v.co+o.location+.002*n
            blocked=0
            for x,y,z in samples:
                distance=tree.ray_cast(origin,x*u+y*w+z*n,.105)[3]
                if distance is not None:
                    blocked+=(1-distance/.105)**1.4
            value=1-.73*blocked/len(samples)
            col=attr.data[i]
            col.color=[c*value for c in col.color[:3]]+[1]
