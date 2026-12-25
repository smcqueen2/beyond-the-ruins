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
    return range(start,len(V))


def fold_apron(body,panel):
    """Two corrective shapes for compression and release. Pin the upper seam."""
    body.shape_key_add(name='Basis')
    gather=body.shape_key_add(name='Gather',from_mix=False)
    settle=body.shape_key_add(name='Settle',from_mix=False)
    for i in panel:
        x,y,z=body.data.vertices[i].co
        t=max(0,min(1,(.965-z)/.59))
        ridge=sin(t*19+4*x+1.2*cos(18*x))
        gather.data[i].co.y-=t*(.011+.013*ridge)
        gather.data[i].co.z+=t*t*(.061+.019*sin(21*x)+.009*ridge)
        settle.data[i].co.y-=t*t*(.013+.009*cos(24*x))
        settle.data[i].co.x+=t*t*.013*sin(7*t+12*x)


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
            height = y+fall**2*(.027*cos(a)+.015*sin(3*a)+.032*sin(a))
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
    return apron()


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


def hood(dye, role):
    # Tailor the opening below the chin, in front of the ears and over the
    # brow. Sweep the crown back into a short trailing point.
    extra = .018 if role=='shepherd' else 0
    if role=='walker':
        # A close linen lining under a turned-back wool cap.
        dye='dcc7a1'
        rings([(1.724,.116,.16,0,0),(1.766,.122,.158,0,0),
               (1.823,.109,.142,-.003,-.014),(1.854,.076,.099,-.019,-.046),
               (1.87,.021,.044,-.037,-.092)],'683721',.006,40)
        rings([(1.719,.116,.159,0,0),(1.728,.126,.165,0,0),
               (1.761,.131,.168,0,0),(1.772,.121,.161,0,0)],'885233',.004,40)
    length = {'guard':.064,'shepherd':.115,'walker':.088}[role]
    w = 41
    rows = [(1.477,.136,.151,0),(1.521,.135,.158,.14),
            (1.558,.119,.156,.48),(1.598,.109,.159,.69),
            (1.665,.113,.162,.74),(1.711,.111,.161,.68),
            (1.751,.111,.16,.56),(1.773,.105,.154,.22),
            (1.779,.105,.153,0),(1.81,.087,.117,0),
            (1.838,.061,.082,0),(1.848,.032,.055,0),(1.84,.006,.015,0)]
    if role=='walker':
        rows = [(1.5,.098,.095,.82),(1.546,.092,.112,.76),
                (1.57,.09,.13,.7),(1.61,.095,.136,.78),
                (1.665,.108,.135,.86),(1.706,.106,.137,.79),
                (1.747,.108,.138,.68),(1.76,.108,.14,.62)]
    if role=='guard':
        rows=rows[:8]
    for j,(y,rx,rz,gap) in enumerate(rows):
        for k in range(w):
            t = k/(w-1)
            a = gap+(2*pi-2*gap)*t
            trail = max(0,(j-9)/3)
            wrinkle = sin(8*a+2*j)*.36+sin(5*a-.36*j)*.64
            r = (.01 if j<4 else .004)*wrinkle
            x = (rx+extra*(1-trail)+r)*sin(a)
            z = (rz+r)*cos(a)-length*trail**2
            v = y+.004*wrinkle-.025*trail**2
            if role=='walker':
                v+=.042*max(0,cos(a))*(1-j/7)**2
                z-=.018*(1-j/7)
            if j<8 and k in [1,w-2]:
                z += .007
            vertex((x,v,z),dye,(1.14 if j<8 and k in [0,w-1] else .92)+.13*wrinkle)
            n = len(V)-1
            if j and k:
                F.append([n-w-1,n-w,n,n-1])


def cape(dye,role):
    drop = {'guard':.115,'walker':.15,'shepherd':.245}[role]
    count = 52
    for j,t in enumerate((0,.045,.13,.38,.65,.83,1)):
        for k in range(count):
            a = k*2*pi/count
            f = sin(10*a+.8*t)*.48+sin(6*a-.52)*.32+sin(17*a)*.20
            fold = (.024-.017*t)*f
            shoulder = (1-t**2)
            x = (.129+.169*shoulder+fold)*sin(a)
            if role=='guard':
                x+=.015*shoulder*sin(a)
            z = (.133+.056*shoulder+fold)*cos(a)
            bias=.054*sin(a+.32) if role=='shepherd' else .012*sin(2*a)
            y = 1.51-(1-t)*(.142+drop*abs(cos(a))**2.4+bias)+.009*f
            if role=='guard':
                # The mail follows the shoulders and lies close to the
                # breast. Let it fall into a short scalloped front point.
                y+=.037*(1-t)*abs(cos(a))**2+.008*sin(12*a)*(1-t)**4
                x*=.946+.054*t
                z*=.936+.064*t
                z+=.006*sin(6*a)*cos(a)*(1-t)
            else:
                # Ease over the sleeve cap even when the arm swings forward.
                # Keep most of the asymmetry at the loose bottom edge.
                ease=sin(a)**2*shoulder
                x+=.034*ease*sin(a)
                z+=.038*ease*cos(a)
                y+=ease*(.058+bias)*min(1,t*4)
            border='aa8856' if j==0 and role!='guard' else dye
            vertex((x,y,z),border,(1.14 if j==1 else .91)+.21*f)
            n = len(V)-1
            if j:
                m = n+1 if k<count-1 else n+1-count
                F.append([n-count,m-count,m,n])
    rings([(1.447,.161,.15,0,0),(1.478,.177,.168,0,0),
           (1.496,.165,.149,0,0),(1.518,.154,.16,0,0),
           (1.535,.134,.141,0,0)],dye,.01,36)
