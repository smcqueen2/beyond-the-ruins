"""Small offline cloth panels, in metres. Only the final mesh goes to glTF."""
from math import cos, sin, pi, sqrt
from mathutils import Vector
from tailoring import V, F, rings, vertex


def apron():
    # A gathered panel pinned at the belt. Position-based cloth with stretch,
    # shear and longer bending springs. Project the cloth outside the gown.
    w, h = 23, 19
    points, springs = [], []
    for row in range(h):
        t = row/(h-1)
        for col in range(w):
            u = 2*col/(w-1)-1
            pleat = sin(15*u+2*t)+.35*sin(24*u-t)
            p = Vector((u*(.129+.063*t), .988-.623*t,
                        .166+.148*t-.044*u*u+.012*pleat))
            n = len(points)
            for dx, dy, stiffness in [(1,0,.84),(0,1,.93),(1,1,.32),(-1,1,.32),(2,0,.13),(0,2,.21)]:
                if row < dy or not 0 <= col-dx < w:
                    continue
                j = n-dx-w*dy
                springs.append((n,j,(p-points[j]).length,stiffness))
            points.append(p)
    prev = [p.copy() for p in points]
    for frame in range(42):
        for i in range(w,len(points)):
            p = points[i]
            velocity = (p-prev[i])*.86
            prev[i] = p.copy()
            p += velocity
            p.y -= .0014
            p.z -= .00045
        for iteration in range(5):
            for i,j,length,k in springs:
                if i < w:
                    continue
                delta = points[i]-points[j]
                delta *= (1-length/max(.0001,delta.length))*k*(1 if j<w else .5)
                points[i] -= delta
                if j>=w:
                    points[j] += delta
            for p in points[w:]:
                t = max(0,min(1,(.99-p.y)/.59))
                outer = (.175+.131*t)*sqrt(max(0,1-(p.x/(.218+.13*t))**2))
                p.z = max(p.z,outer+.005)
    start = len(V)
    for i,p in enumerate(points):
        row,col = divmod(i,w)
        tone = .93+.095*sin(30*col/(w-1)+row*.06-15)
        vertex(p,'ae885b' if row==h-2 else 'dcc7a1',tone)
        if col and row:
            n = start+i
            F.append([n-w-1,n-1,n,n-w])


def kerchief():
    # Open linen sheet with a turned leading edge and a biased trailing corner.
    # Width, depth and face opening vary independently at temple and jaw.
    rows = [(1.422,.177,.172,.91),(1.436,.172,.17,.90),
            (1.493,.142,.14,.87),(1.56,.123,.136,.79),
            (1.63,.105,.147,.82),(1.695,.103,.151,.76),
            (1.731,.10,.157,.58),(1.752,.097,.154,.29),
            (1.759,.094,.15,0),(1.796,.076,.119,0),
            (1.818,.049,.082,0),(1.829,.016,.034,0),(1.83,.001,.001,0)]
    width = 39
    for j,(y,rx,rz,gap) in enumerate(rows):
        for k in range(width):
            t = k/(width-1)
            a = gap+(2*pi-2*gap)*t
            edge = min(t,1-t)
            fall = max(0,(1.745-y)/.323)
            ripple = .65*sin(11*a+3*y)+.35*sin(18*a-6*y)
            gathered = (.003+.018*fall)*ripple
            x = (rx+gathered)*sin(a)+.012*fall*sin(2*a+.9)
            z = (rz+gathered)*cos(a)+.012-.024*fall
            height = y+fall**2*(.062*cos(a)+.015*sin(3*a)+.018*sin(a))
            if j>=8:
                z += (y-1.76)*.41
            if j<8 and k in (1,width-2):
                z += .005
            tint = 'e6d8bc' if j==0 or (edge<.02 and j<8) else 'd9caad'
            vertex((x,height,z),tint,.92+.13*ripple*(.28+fall))
            n = len(V)-1
            if j and k:
                F.append([n-width-1,n-width,n,n-1])


def sleeve(x, coat, trim):
    # A single continuous tube. Transfer weights over a broad elbow region.
    rings([(y,r,r*1.06,x,0) for y,r in [
        (.813,.041),(.859,.045),(.87,.052),(.883,.048),(.905,.054),
        (.98,.058),(1.036,.063),(1.057,.071),(1.076,.065),(1.094,.069),
        (1.112,.064),(1.129,.071),(1.148,.066),(1.23,.071),
        (1.325,.077),(1.381,.079),(1.421,.064),(1.453,.022)]],coat,.006,20)
    rings([(.807,.044,.047,x,0),(.816,.046,.049,x,0),(.856,.048,.052,x,0),
           (.862,.046,.051,x,0)],trim,.002,20)


def gown(coat,trim):
    rings([(.194,.331,.292,0,0),(.211,.328,.29,0,0)],trim,.018,52)
    rings([(.204,.33,.29,0,0),(.235,.322,.286,0,0),(.36,.302,.263,0,0),
           (.53,.282,.233,0,0),(.665,.268,.211,0,0),(.77,.235,.183,0,0),
           (.885,.197,.151,0,0),(.972,.168,.126,0,0,.38),
           (1.018,.168,.126,0,0,.26)],coat,.02,52)
    apron()


def grip(x, sign, skin):
    # Flatten the palm over the rim, with four fingers down the outside.
    from tailoring import limb
    rings([(.746,.027,.043,x,0),(.77,.039,.047,x,0),
           (.795,.034,.037,x,0),(.83,.03,.029,x,0)],skin,0,14)
    for i in range(4):
        z = (i-1.5)*.019
        tip = x+sign*(.038-.003*abs(i-1.5))
        limb((x+sign*.014,.773,z),(tip,.746,z),.012,.011,skin,9)
        limb((tip,.75,z),(tip-sign*.007,.71+.007*abs(i-1.5),z),.011,.009,skin,9)
    limb((x-sign*.022,.788,.017),(x-sign*.057,.749,.024),.017,.012,skin,10)
