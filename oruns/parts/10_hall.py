"""Orun. A cast, rib-vaulted hall with a sunset-facing open loggia."""
from math import pi, sin, cos, sqrt, tau
from mathutils import Vector
import bpy
import bmesh


class Forge:
    """Closed profile sweeps, batched by finish to keep draw calls low."""
    def __init__(self):
        self.groups = {}

    def loft(self, mat, rings):
        vs, fs = self.groups.setdefault(mat, ([], []))
        n = len(rings[0])
        base = len(vs)
        fs.append(tuple(range(base+n-1, base-1, -1)))
        for j, loop in enumerate(rings):
            vs.extend(loop)
            if j:
                i = base + (j-1)*n
                for a in range(n):
                    b = (a+1) % n
                    fs.append((i+a, i+b, i+b+n, i+a+n))
        fs.append(tuple(range(len(vs)-n, len(vs))))

    def block(self, mat, x, y, z, w, d, h, b=0, a=0):
        # Cast edges with chamfered corners, in the local XZ plane.
        u, v, t = w/2, h/2, d/2
        if b:
            b = min(b, .8*u, .8*v, .8*t)
            shape = [(u-b,v),(-u+b,v),(-u,v-b),(-u,-v+b),(-u+b,-v),(u-b,-v),(u,-v+b),(u,v-b)]
            layers = [(-t,b*.5),(-t+b,0),(t,0)]
        else:
            shape = [(u,v),(-u,v),(-u,-v),(u,-v)]
            layers = [(-t,0), (t,0)]
        ca, sa = cos(a), sin(a)
        rings = []
        for dy, bevel in layers:
            pts = []
            for p, q in shape:
                i, j = p*(1-bevel/u), q*(1-bevel/v)
                pts.append((x+i*ca-j*sa, y+dy, z+i*sa+j*ca))
            rings.append(pts)
        self.loft(mat, rings)

    def tube(self, mat, path, radius, n=10):
        pts = list(map(Vector, path))
        radii = radius if isinstance(radius, (tuple, list)) else [radius]*len(pts)
        rings = []
        side = None
        for i, point in enumerate(pts):
            dz = (pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)]).normalized()
            if side is None:
                side = Vector((1,0,0) if abs(dz.x)<.85 else (0,1,0))
            up = dz.cross(side).normalized()
            side = up.cross(dz)
            rings.append([point+radii[i]*(side*cos(tau*j/n)+up*sin(tau*j/n)) for j in range(n)])
        self.loft(mat, rings)

    def spindle(self, mat, x, y, profile, n=12):
        self.tube(mat, [(x,y,z) for z,r in profile], [r for z,r in profile], n)

    def arch(self, mat, spring, profile, start=0, end=pi, n=64, legs=False):
        rings = []
        for j in range(n+1):
            a = start+(end-start)*j/n
            rings.append([(r*cos(a), y, spring+r*sin(a)) for r,y in profile])
        if legs:
            rings.insert(0, [(r,y,0) for r,y in profile])
            rings.append([(-r,y,0) for r,y in profile])
        self.loft(mat, rings)

    def emit(self, ctx):
        for mat, (verts, faces) in self.groups.items():
            mesh = bpy.data.meshes.new('Hall.'+mat)
            mesh.from_pydata(verts, [], faces)
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            assert all(e.is_manifold for e in bm.edges)
            bm.to_mesh(mesh)
            bm.free()
            mesh.update()
            mesh.shade_smooth()
            mesh.set_sharp_from_angle(angle=.56)
            mesh.materials.append(ctx.kit.mat(mat))
            ob = bpy.data.objects.new(mesh.name, mesh)
            ctx.col().objects.link(ob)
            ctx.kit.adopt(ob)


def pavement(f, room, gate):
    b = f.block
    xmin, xmax = room['innerX']
    y0 = room['innerY'][0]
    y1 = gate['y'][1]
    depth = room['wall']
    b('black',0,(y0+y1)/2,-(depth+.05)/2,xmax-xmin,y1-y0,depth-.05)
    # Two flush bronze tracks with individual transverse cast-iron drain bars.
    for s in (-1,1):
        track = 1.93*s
        b('black',track,(y0+y1)/2,-.03,.14,y1-y0,.055)
        for sign in (-1,1):
            b('brass',track+.059*sign,(y0+y1)/2,-.025,.019,y1-y0,.05)
        for j in range(208):
            b('iron',track,y0+(j+.5)*(y1-y0)/208,-.012,.102,.023,.024)
    xs = [-7.5,-6.4,-5.25,-4.16,-3.08,-2.,-1.86,-.61,.61,1.86,2.,3.08,4.16,5.25,6.4,7.5]
    for c,(x0,x1) in enumerate(zip(xs,xs[1:])):
        if x1-x0 < .2:
            continue
        ys = [y0]+[y0+i+(.4 if c in (1,3,6,8,11,13) else 0) for i in range(1,15)]+[y1]
        for ya,yb in zip(ys,ys[1:]):
            def rect(z,e):
                return [(x0+e,ya+e,z),(x1-e,ya+e,z),(x1-e,yb-e,z),(x0+e,yb-e,z)]
            f.loft('floor',[rect(-.05,.003),rect(-.006,.003),rect(0,.009)])
    for dy in (.018,.122):
        b('bronze',0,y1-dy,.002,6.5,.033,.004)


def facade(f, room, portal):
    b, t, turn = f.block, f.tube, f.spindle
    z = portal['spring']
    r, r2 = portal['clearRadius'], portal['outerRadius']
    y0, y1 = portal['y']
    half = room['innerX'][1]+room['wall']
    ceiling = room['z'][1]
    # Fill the entire upper wall right down to the arch soffit.
    crown = []
    for i in range(81):
        a = i*pi/80
        x, h = r*cos(a), z+r*sin(a)
        crown.append([(x,y0,h),(x,y1,h),(x,y1,ceiling),(x,y0,ceiling)])
    f.loft('plaster', crown)
    for s in (-1,1):
        b('plaster',s*(half+r)/2,(y0+y1)/2,ceiling/2,half-r,y1-y0,ceiling)
    def band(mat, inner, outer, face, back, bevel):
        f.arch(mat,z,[(inner,back),(inner,face+bevel),(inner+bevel,face),
                      (outer-bevel,face),(outer,face+bevel),(outer,back)],n=80,legs=True)
    band('plaster',r,r2,9.94,y0,.058)
    band('bronze',r+.055,r+.103,9.885,9.96,.016)
    band('iron',r+.286,r2-.024,9.863,9.98,.032)
    band('bronze',r+.308,r+.357,9.80,9.89,.015)
    band('brass',r+.492,r+.532,9.825,9.91,.012)
    for j in range(25):
        a = pi*(j+.5)/25
        k = j == 12
        f.arch('plaster' if k else 'bronze',z,
               [(3.53,9.91),(3.53,9.75),(3.58,9.69),(4.17 if k else 3.84,9.69),
                (4.21 if k else 3.88,9.78),(4.21 if k else 3.88,10.19)],
               a-.106 if k else a-.027,a+.106 if k else a+.027,4 if k else 2)
        if k:
            b('iron',0,9.655,5.533,.39,.14,.685,.036)
        for radius in (3.634,3.773):
            x,h = radius*cos(a),z+radius*sin(a)
            t('iron' if not k else 'brass',[(x,9.573 if k else 9.658,h),(x,9.71,h)],.041,6)
    for s in (-1,1):
        # Battered pier foot, base plates, and freestanding gas riser.
        for i,x in enumerate((3.635,6.99)):
            x *= s
            def pier(z,w,y):
                return [(x-w,y+.08,z),(x-w+.08,y,z),(x+w-.08,y,z),(x+w,y+.08,z),
                        (x+w,10.23,z),(x-w,10.23,z)]
            f.loft('plaster',[pier(0,.385,9.56),pier(.23,.385,9.56),
                              pier(.31,.343,9.61),pier(1.38,.274,9.67)])
            b('bronze',x,9.902,1.365,.624,.594,.143,.035)
            if i:
                b('plaster',x,9.966,3.57,.566,.50,4.4,.068)
                for h in (1.52,4.1,4.23):
                    b('iron',x,9.906,h,.69,.6,.099,.024)
        x = s*3.73
        turn('iron',x,9.71,[(0,.138),(.1,.138),(.14,.102),(.7,.087),(.74,.064),
                            (1.87,.064),(1.94,.092),(2.01,.065)],14)
        for h in (.18,.74,1.29,1.86):
            t('brass',[(x,9.71,h),(x,9.71,h+.039)],.105,12)
        for px in (3.41,3.85,6.81,7.17):
            t('iron',[(s*px,9.587,1.365),(s*px,9.63,1.365)],.039,6)
        # Nested utility pipes disappearing through the ceiling.
        for j, (px,rad,lo) in enumerate(((3.992,.14,2.85),(4.32,.088,3.49),(6.54,.128,.14))):
            x,y = s*px,9.86+.067*j
            path = [(x,10.225,lo),(x,y+.144,lo),(x,y+.045,lo+.032),
                    (x,y,lo+.12),(x,y,5.99)]
            t('iron',path,rad,16)
            for h,w in ((lo+.14,.07),(lo+.29,.19),(lo+.56,.037),(4.64,.17),(5.41,.073)):
                turn('bronze',x,y,[(h,rad*1.25),(h+w*.24,rad*1.45),(h+w,rad*1.45)],12)
            b('iron',x,10.05,4.7,.35,.31,.27,.02)
            for k in range(8):
                a = k*tau/8
                u, v = x+rad*1.19*cos(a), y+rad*1.19*sin(a)
                t('brass',[(u,v,lo+.399),(u,v,lo+.50)],.024,6)
            # Raised longitudinal ribs and ring clips on the filter housing.
            for k in range(6):
                a = k*pi/5
                u,v = x+rad*cos(a),y-rad*sin(a)
                t('bronze',[(u,v,lo+.57),(u,v,min(lo+1.11,4.53))],.018,6)
            turn('brass',x,y,[(lo+.268,rad*1.08),(lo+.287,rad*1.21)],14)
        for px in (4.255,5.71):
            sconce(f, s*px,10.20,1.879,-1)
        for h in (.125,.27,5.61):
            b('bronze',s*5.705,10.134,h,3.51,.157,.132,.026)


def sconce(f, x, y, z, side):
    b = f.block
    b('bronze',x,y+.05*side,z,.314,.132,1.149,.041)
    b('iron',x,y+.12*side,z,.241,.068,1.047,.014)
    for a in (-1,1):
        for c in (-1,1):
            b('amber',x+a*.061,y+.154*side,z+c*.207,.046,.046,.351,.013)
        b('brass',x,y+.135*side,z+a*.495,.266,.108,.063,.016)
    b('bronze',x,y+.158*side,z,.036,.072,1.09)


def rear(f, room):
    b, t = f.block, f.tube
    width, depth, h = room['innerX'][1], room['wall'], room['z'][1]
    y = room['innerY'][0]
    b('plaster',0,y-depth/2,h/2,2*(width+depth),depth,h)
    for s in (-1,1):
        x = (width+depth/2)*s
        b('plaster',x,(room['innerY'][1]+y)/2,h/2,depth,room['innerY'][1]-y,h)
        for xx in (2.86,4.95,7.12):
            b('bronze',s*xx,y+.019,3.31,.195,.051,5.15,.02)
        for xx in (3.92,6.04):
            sconce(f,xx*s,y,3.64,1)
        for j in range(3):
            z = 4.54+j*.195
            t('bronze' if j==1 else 'iron',[(0,y+.114,z),(s*7.20,y+.114,z),
                                           (s*7.395,y+.257,z),(s*7.395,10.2,z)],.071,10)
        for xx in (1.83,2.096):
            t('iron',[(s*xx,-4.835,0),(s*xx,-4.835,h)],.09,12)
            for z in (.14,.24,2.57,3.8,4.43):
                t('bronze',[(s*xx,-4.835,z),(s*xx,-4.835,z+.077)],.117,12)

    # Closed inset split pressure doors, central seam and layered rebate.
    r, spring = 1.45, 3.4-1.45
    for ri,ro,front,mat in [(1.20,r,-4.75,'iron'),(1.325,1.385,-4.71,'bronze'),
                            (1.195,1.235,-4.729,'brass')]:
        f.arch(mat,spring,[(ri,-5.02),(ri,front-.016),(ri+.014,front),
                           (ro-.015,front),(ro,front-.016),(ro,-5.02)],n=48,legs=True)
    for s in (-1,1):
        rings = []
        for i in range(23):
            a = (i/22)*pi*.5
            x, z = s*(.009+1.214*sin(a)),spring+1.221*cos(a)
            rings.append([(x,-5.01,0),(x,-4.871,0),(x,-4.871,z),(x,-5.01,z)])
        f.loft('iron',rings)
        b('bronze',s*.069,-4.859,1.554,.091,.083,3.087,.022)
        for k in range(6):
            b('bronze',s*.67,-4.846,.285+k*.422,.905,.056,.358,.021)
            b('iron',s*.67,-4.81,.285+k*.422,.768,.027,.261,.01)
        for k in range(4):
            b('black',s*.646,-4.786,1.947+k*.055,.603,.034,.034)
        b('cyan',s*.69,-4.806,2.52,.53,.038,.036)
        for j in range(9):
            a = (j+.5)*pi/18
            x,z = s*1.297*cos(a),spring+1.297*sin(a)
            t('brass',[(x,-4.76,z),(x,-4.71,z)],.037,6)
    for i,(mat,r) in enumerate([('iron',.43),('brass',.366),('black',.306),('bronze',.232),('cyan',.07)]):
        t(mat,[(0,-4.835+i*.05,1.37),(0,-4.741+i*.05,1.37)],r,24)


def vault(f, room, trusses):
    b,t = f.block, f.tube
    height, z0 = room['z'][1], trusses['z'][0]
    ya, yb = room['innerY']
    w, d = room['innerX'][1], room['wall']
    b('iron',0,(ya+yb)/2,height+d/2,2*(w+d),yb-ya+2*d,d)
    # Segmented plaster soffit and four reinforced elliptical cross ribs.
    def trace(y,profile,n=36):
        rings = []
        for j in range(n+1):
            a = pi*j/n
            rings.append([((w-e)*cos(a),y+dy,z0+(height-z0-e)*sin(a)) for dy,e in profile])
        return rings
    for a,c in zip([ya]+trusses['y'],trusses['y']+[yb]):
        centre = (a+c)/2
        l = (c-a)*.5
        vault_rings = trace(centre,[(-l,.051),(l,.051),(l,0),(-l,0)])
        for ring in vault_rings:
            for i in (2,3):
                x,y,z = ring[i]
                ring[i] = (x,y,height)
        f.loft('plaster',vault_rings)
        if c-a > 1:
            for y in (a+(c-a)/3,c-(c-a)/3):
                f.loft('bronze',trace(y,[(-.032,0),(-.032,.088),(.032,.088),(.032,0)]))
    for y in trusses['y']:
        f.loft('iron',trace(y,[(-.167,0),(-.167,.246),(-.125,.292),
                                     (.125,.292),(.167,.246),(.167,0)]))
        for idx in (-1,1):
            f.loft('bronze',trace(y+idx*.113,[(-.035,.26),(-.035,.323),(.035,.323),(.035,.26)]))
        for x in (0,2.06,-2.06,4.23,-4.23,5.96,-5.96):
            z = z0+(height-z0-.292)*sqrt(1-(x/(w-.292))**2)
            b('bronze',x,y,z,.368,.51,.192,.035)
            b('iron',x,y,z-.055,.238,.535,.158,.022)
    for s in (-1,1):
        b('iron',s*6.196,9.35,4.618,1.003,.395,.337,.052)
        for j,(x,z,r) in enumerate(((5.77,4.77,.113),(6.05,4.66,.084),(6.27,4.51,.134),(6.54,4.39,.058))):
            t('bronze' if j==1 else 'iron',[(s*x,ya,z),(s*x,yb,z)],r,14)
            for y in trusses['y']:
                t('bronze',[(s*x,y-.204,z),(s*x,y+.204,z)],1.22*r,12)
        # Cross-ceiling bundled cables, different depths and sag.
        for j in range(6):
            x0,x1 = .153+.06*j,5.82+.141*j
            y0 = 9.37-.138*j
            z1 = 4.72-.043*j
            nodes = []
            for i in range(21):
                u = i/20
                nodes.append((s*(x0+(x1-x0)*u), y0+.17*sin(u*pi*2+j)+u*(9.32-y0),
                              5.72*(1-u)+z1*u-(.55+.080*j)*4*u*(1-u)))
            t('black' if j!=2 else 'bronze',nodes,.021+.011*(j%3),7)
            for k in (4,13,17):
                p = Vector(nodes[k])
                t('brass',[p,p.lerp(Vector(nodes[k+1]),.142)],.039+.011*(j%3),7)
        for j in range(3):
            x = s*(4.2+.2*j)
            for y1,y2 in zip(trusses['y'],trusses['y'][1:]):
                pts = [(x+s*.19*sin(pi*i/10),y1+(y2-y1)*i/10,
                        5.32-(.63+.21*j)*sin(pi*i/10)) for i in range(11)]
                t('black',pts,.026+.008*j,7)
        b('iron',s*.393,8.96,5.785,.831,1.12,.275,.045)


def lantern(f, position, radius, height):
    x,y,z = position
    t = f.tube
    t('iron',[(x,y,z+height/2),(x,y,5.81)],.017,8)
    def turn(mat, profile, n=16):
        f.spindle(mat,x,y,[(z+dz,r) for dz,r in profile],n)
    f.spindle('bronze',x,y,[(5.299,.032),(5.40,.047),(5.483,.117),(5.717,.174),(5.84,.174)])
    # Three bridle chains transfer the weight from the lantern shoulder.
    for i in range(3):
        a = i*tau/3
        p = Vector((x+.145*cos(a),y+.145*sin(a),z+.227))
        q = Vector((x,y,z+.629))
        t('bronze',[p,q],.009,6)
        for j in range(6):
            t('brass',[p.lerp(q,(j+.22)/6),p.lerp(q,(j+.53)/6)],.0145,6)
    turn('amber',[(-.239,.085),(-.162,.195),(-.059,.246),(.068,.246),(.176,.185),(.244,.089)],20)
    for s in (-1,1):
        turn('brass',[(s*dz,r) for dz,r in ((.20,.17),(.221,.178),(.252,.132),(.267,.082),
                                           (.307,.051),(.322,.065),(.34,.033),(height/2,.021))],14)
        turn('bronze',[(s*.111,.224),(s*.128,.256),(s*.148,.244)],20)
    turn('brass',[(-.023,.26),(-.017,radius),(.017,radius),(.023,.26)],24)
    # Diamond lattice enclosing the amber diffuser.
    profile = [(-.224,.152),(-.130,.251),(0,.276),(.13,.251),(.224,.152)]
    for j in range(14):
        a = tau*j/14
        for s in (-1,1):
            pts = []
            for k,(dz,r) in enumerate(profile):
                angle = a+s*(k%2)*pi/14
                pts.append((x+r*cos(angle),y+r*sin(angle),z+dz))
            t('bronze',pts,.011,5)
        if j%2 == 0:
            t('brass',[(x+r*cos(a),y+r*sin(a),z+dz) for dz,r in profile],.014,5)


def build(ctx):
    plan = {item['id']: item for item in ctx.P['parts'][ctx.part]['items']}
    room, gate, lights = plan['room'], plan['portal'], plan['pendants']
    f = Forge()
    pavement(f,room,gate)
    facade(f,room,gate)
    rear(f,room)
    vault(f,room,plan['trusses'])
    assert len(lights['positions']) == lights['count']
    for point in lights['positions']:
        lantern(f, point, lights['r'], lights['h'])
    f.emit(ctx)
    ctx.kit.report(ctx.part)
