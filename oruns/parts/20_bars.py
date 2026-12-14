"""Orun's publicans, travellers, cellar racks, drinks and banquettes."""
import bpy
import json
from collections import Counter
from math import sin, cos, tau, pi, radians
from random import Random
from mathutils import Vector


class Bench:
    """Batch oriented profiles by fixture. Keep names and materials on the editable pieces."""
    def __init__(self, ctx, side):
        self.ctx = ctx
        self.side = side
        self.reset()

    def reset(self):
        self.v, self.f, self.m, self.smooth, self.keys = [], [], [], [], {}
        self.cast, self.actors, self.motions = {}, [], []
        self.actor = self.motion = 0

    def bind(self, actor, base, neck, shoulders, facing=1):
        """Record pivots in the same mirrored space as the generated vertices."""
        self.actor, self.motion = actor, 0
        left = facing * self.side
        self.cast[str(actor)] = {
            name: (self.side*x,y,z) for name,(x,y,z) in
            (('base',base),('neck',neck),('left',shoulders[left]),('right',shoulders[-left]))
        }

    def finish(self, name):
        name = ('East.' if self.side > 0 else 'West.') + name
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        for key in self.keys:
            mesh.materials.append(self.ctx.kit.mat(key))
        mesh.polygons.foreach_set('material_index', self.m)
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        if self.cast:
            obj['cast'] = json.dumps(self.cast, separators=(',',':'))
            for attr,values in (('actor',self.actors),('motion',self.motions)):
                mesh.attributes.new(attr, 'FLOAT', 'POINT').data.foreach_set('value',values)
            counts = Counter(zip(self.actors, self.motions))
            for key in self.cast:
                groups = [counts[int(key), i] for i in range(6)]
                assert all(groups[i] for i in (0,1,2,5)), (name, key, groups)
                print('[cast]',name,key,'vertices by motion',groups)
        self.ctx.col().objects.link(obj)
        self.ctx.kit.adopt(obj)
        self.reset()

    def volume(self, mat, rings, smooth=True):
        start = len(self.v)
        n = len(rings[0])
        for row in rings:
            self.v.extend((self.side*x,y,z) for x,y,z in row)
        self.actors.extend([self.actor]*(len(self.v)-start))
        self.motions.extend([self.motion]*(len(self.v)-start))
        def face(ids, key, soften=False):
            self.f.append(ids if self.side > 0 else ids[::-1])
            self.m.append(self.keys.setdefault(key, len(self.keys)))
            self.smooth.append(soften)
        mats = [mat]*(len(rings)-1) if isinstance(mat, str) else mat
        face(tuple(range(start,start+n))[::-1], mats[0])
        for j, key in enumerate(mats):
            for k in range(n):
                a, b = start+k, start+(k+1)%n
                face((a,b,b+n,a+n), key, smooth)
            start += n
        face(tuple(range(start,start+n)), mats[-1])

    def box(self, mat, x, y, z, w, d, h, angle=0, chamfer=0):
        c, s = cos(angle),sin(angle)
        rings = []
        for dz, e in ([(-h/2,chamfer),(chamfer-h/2,0),(h/2-chamfer,0),(h/2,chamfer)]
                      if chamfer else [(-h/2,0),(h/2,0)]):
            rings.append([(x+i*(w/2-e)*c-j*(d/2-e)*s,y+i*(w/2-e)*s+j*(d/2-e)*c,z+dz)
                          for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))])
        self.volume(mat,rings,False)

    def lathe(self, mat, x, y, zr, n=12):
        self.volume(mat,[[(x+r*cos(tau*i/n),y+r*sin(tau*i/n),z) for i in range(n)] for z,r in zr])

    def loft(self, mat, y, rows, n=16, folds=0):
        rings=[]
        for j,(x,z,rx,ry) in enumerate(rows):
            ring=[]
            for i in range(n):
                t=tau*i/n
                q=1+folds*(.9*cos(7*t+.26*j)+.5*sin(11*t-.18*j)+.34*cos(4*t-.22*j))
                ring.append((x+rx*cos(t)*q, y+ry*sin(t)*q,z))
            rings.append(ring)
        self.volume(mat,rings)

    def path(self, mat, pts, r, n=8):
        pts=list(map(Vector,pts))
        rings=[]
        for j,p in enumerate(pts):
            v=(pts[min(len(pts)-1,j+1)]-pts[max(0,j-1)]).normalized()
            if not j:
                u=v.orthogonal().normalized()
            else:
                u=(u-v*u.dot(v)).normalized()
            w=v.cross(u)
            radius=r[j] if isinstance(r,(list,tuple)) else r
            rings.append([p+radius*(cos(tau*i/n)*u+sin(tau*i/n)*w) for i in range(n)])
        self.volume(mat,rings)

    def rod(self, mat, a,b,r,n=8):
        self.path(mat,[a,b],r,n)

    def egg(self, mat, x,y,z,rx,ry,rz,n=10):
        self.loft(mat,y,[(x,z+rz*sin(t),rx*cos(t),ry*cos(t))
                         for t in (-1.45,-.96,-.48,0,.48,.96,1.45)],n)


def drink(b, rng, x,y,z,cup=False):
    if cup:
        b.lathe(['brass','iron','brass','bottle'],x,y,
                [(z,.049),(z+.018,.047),(z+.119,.056),(z+.13,.057),(z+.13,.05)],10)
        return
    tint=rng.choice(['bottle','teal','bottle','teal','clay','bronze'])
    light=rng.choice(['brass','amber','bronze','brass','amber','cyan' if tint=='teal' else 'red'])
    r=rng.uniform(.048,.081)
    h=rng.uniform(.25,.42)
    b.lathe([tint,light,tint,tint,tint,'brass'],x,y,
        [(z,.85*r),(z+.055*h,r),(z+h*rng.uniform(.12,.27),r),(z+.56*h,r),
         (z+.69*h,r*.38),(z+.92*h,r*.38),(z+h,r*.46)],8)


def counter(b,rng,spec):
    x0,x1=spec['x']
    u,v=spec['y']
    h=spec['z'][1]
    mid=(u+v)/2
    for mat,x,z,w,d,t,e in [
        ('black',4.95,.47,.66,8.58,.94,.02), ('iron',4.92,.068,.76,8.66,.136,.014),
        ('brass',4.92,.15,.753,8.65,.028,.006), ('amber',4.93,.922,.736,8.67,.052,0),
        ('bronze',4.925,.97,.795,8.69,.056,.008),('iron',(x0+x1)/2,h-.055,x1-x0,v-u,.11,.019),
        ('brass',4.508,1.035,.021,8.65,.016,0)]:
        b.box(mat,x,mid,z,w,d,t,chamfer=e)
    b.rod('brass',(4.34,.75,.19),(4.34,9.15,.19),.035,12)
    for j in range(12):
        y=.99+j*.72
        b.box('bronze',4.6,y,.521,.068,.705,.749,chamfer=.019)
        b.box('clay',4.563,y,.54,.022,.63,.655,chamfer=.007)
        b.box('iron',4.536,y+.327,.54,.061,.047,.815,chamfer=.009)
        b.box('iron',5.286,y,.552,.032,.67,.72)
        b.box('brass',5.309,y,.803,.029,.22,.028)
        for z in (.215,.883):
            b.rod('brass',(4.488,y+.327,z),(4.522,y+.327,z),.03)
        if not j%2:
            b.path('iron',[(4.58,y,.12),(4.36,y,.12),(4.34,y,.19)],.043)
        if j in (0,3,6,11):
            x=5.097
            b.lathe(['iron','brass','bronze','brass','iron','brass'],x,y,
                    [(h,.166),(1.17,.166),(1.205,.104),(1.68,.104),(1.71,.126),(1.84,.126),(1.89,.064)],14)
            b.lathe('amber',x,y,[(1.46,.107),(1.49,.107)])
            for s in (-1,1):
                b.path('brass',[(x,y,1.56),(4.94,y+.107*s,1.56),(4.895,y+.129*s,1.50),(4.895,y+.129*s,1.42)],.024)
                b.rod('black',(4.944,y+.107*s,1.56),(4.911,y+.107*s,1.715),(.017,.032))
        else:
            drink(b,rng,5.08,y,h)
    for j in range(6):
        y=1.5+j*1.35
        drink(b,rng,4.75,y-.41,h)
        drink(b,rng,4.66,y-.035,h,True)
        drink(b,rng,4.91,y+.29,h,j%2)
    b.finish('Taproom')


# Each inscription is made of individual strokes ending in brass surrounds.
GLYPHS=(
    [[(-4,1),(-4,4),(0,7),(4,4),(4,1),(0,1),(0,-6)], [(-3,-5),(3,-5)]],
    [[(-4,2),(0,7),(4,2)],[(0,3),(0,-6)],[(-4,-1),(-4,-5),(4,-5)]],
    [[(-4,5),(3,5),(3,-1),(-3,-1),(-3,-6),(4,-6)],[(0,7),(0,2)]],
    [[(-4,-4),(-4,3),(-1,6),(4,6)],[(1,3),(1,-6)], [(-1,-2),(4,-2)]],
    [[(-4,1),(0,7),(4,1),(0,-2),(-4,1)],[(0,-2),(0,-6)],[(3,-5),(4,-5)]],
    [[(-4,6),(-4,-5),(0,-6),(4,-5),(4,2)],[(0,6),(0,-2)]]
)


def inscription(b,rng,x,y,z,front):
    def point(a,u,t):
        return (x+a,y-t,z+u) if front else (x-t,y+a,z+u)
    def slab(mat,a,u,t,w,h,d):
        b.box(mat,*point(a,u,t),w if front else d,d if front else w,h)
    slab('bronze',0,0,0,1.68,.6,.05)
    slab('black',0,0,.024,1.62,.528,.01)
    for i,g in enumerate(rng.sample(GLYPHS,5)):
        for path in g:
            b.path('cyan',[point((i-2)*.303+a*.026,c*.028,.030) for a,c in path],.015,6)
    for s in [-1,1]:
        slab('brass',0,s*.259,.031,1.63,.022,.019)
        slab('brass',s*.80,0,.032,.024,.51,.014)


def cellar(b,rng,spec):
    u,v=spec['y']
    b.box('iron',7.39,(u+v)/2,1.97,.22,v-u,3.94)
    b.box('leather',7.065,(u+v)/2,.488,.62,v-u,.976,chamfer=.02)
    for j in range(5):
        y=1.4+1.735*j
        b.box('bronze',6.748,y,3.477,.288,1.73,.82,chamfer=.018)
        b.box('iron',6.944,y,3.688,.739,1.724,.335,chamfer=.03)
        inscription(b,rng,6.6,y,3.466,False)
        b.box('bronze',6.805,y,.485,.11,1.653,.88,chamfer=.02)
        b.box('iron',6.737,y,.504,.05,1.52,.721)
        for n in range(4):
            b.box('brass',6.708,y,.58+n*.06,.021,.849,.022)
    for j in range(6):
        y=.598+j*1.722
        b.lathe(['iron','brass','bronze','iron','bronze','brass','iron'],6.69,y,
            [(0,.097),(.15,.097),(.22,.078),(.88,.078),(1,.089),(3.024,.056),(3.10,.096),(3.923,.096)])
        for h in [1.64,2.36,3.07]:
            b.lathe('brass',6.69,y,[(h-.083,.078),(h,.078)],10)
            b.rod('iron',(6.7,y,h-.19),(7.32,y,h-.05),.039)
    for k,h in enumerate([1,1.688,2.386,3.074]):
        b.box('iron',6.944,4.874,h-.053,.73,8.672,.106,chamfer=.022)
        b.box('brass',6.565,4.874,h-.043,.03,8.676,.042)
        b.box('amber',6.69,4.874,h-.116,.048,8.636,.026)
        if k==3: continue
        for j in range(5):
            for i in range(8):
                y=.851+j*1.722+i*.174
                drink(b,rng,6.76+rng.uniform(-.044,.09),y,h)
    # The projection of the sign lies above a shallow bulkhead connecting to the side cabinet.
    inscription(b,rng,6.44,9.325,3.5,True)
    b.box('iron',6.423,9.313,3.15,1.642,.074,.101)
    b.box('amber',6.423,9.309,3.087,1.51,.06,.027)
    b.finish('Cellar')


def stool(b,x,y,seat,r):
    b.lathe(['iron','brass','leather','leather'],x,y,
            [(seat-.132,.268),(seat-.105,r),(seat-.069,r),(seat-.023,r-.005),(seat,r-.04)],20)
    for j in range(4):
        c,s=cos(pi/4+pi*j/2),sin(pi/4+pi*j/2)
        b.path(['black','brass','iron','brass'],[(x+c*t,y+s*t,h) for h,t in
            [(0,.275),(.035,.275),(.09,.269),(.552,.209),(.623,.204)]],[.04,.038,.03,.024,.043])
    pts=[(x+.249*cos(tau*j/20),y+.249*sin(tau*j/20),.207) for j in range(21)]
    b.path('brass',pts,.019,6)


def expression(b,x,y,h,kind,skin,hood):
    # The dark orbital rim stays visible when the luminous part of the eye blinks.
    xx=x+(.19 if hood else .127)
    eye='amber' if kind%2 else 'cyan'
    slope=(.014,-.009,-.013,.02,.012,-.018)[kind]
    for s in (-1,1):
        yy=y+s*.067
        b.egg('black',xx,yy,h,.041,.05,.038)
        if hood:
            b.path('bronze',[(xx+.015,yy+s*.042,h+.004),
                (xx+.023,yy+s*.026,h+.026+slope),(xx+.029,yy-s*.028,h+.019)],
                [.009,.014,.005],7)
        else:
            b.path(skin,[(xx-.072,y+s*.107,h+.041),(xx-.007,yy+s*.032,h+.032+slope),
                         (xx+.047,yy-s*.013,h+.026)], [.038,.034,.016])
            b.path(skin,[(x+.045,y+s*.119,h-.007),(x+.11,yy+s*.029,h-.03),
                         (xx+.03,yy-s*.006,h-.028)], [.021,.024,.011],7)
            # Tapered decorative streaks on the cheekbones.
            for j in range(2):
                b.rod('brass' if kind in (0,3) else 'leather',
                      (x+.077-j*.022,y+s*(.124+j*.009),h-.013),
                      (x+.071-j*.017,y+s*(.104+j*.009),h-.064+j*.007),(.008,.002),6)
        b.motion=5
        b.egg(eye,xx+.031,yy,h,.019,.032,.019 if kind in (0,3) else .015,9)
        b.egg('black',xx+.048,yy-.004,h,.005,.008,.015 if kind==5 else .011,7)
        b.egg('cream',xx+.051,yy-.008,h+.006,.004,.004,.004,6)
        b.motion=2
    if hood:
        # Three breathing slits across a covered face.
        for j in range(3):
            r=.062-j*.008
            b.path('iron' if kind==1 else 'bronze',[(x+.184,y-r,h-.049-j*.019),
                    (x+.214-j*.003,y,h-.055-j*.019),(x+.184,y+r,h-.049-j*.019)],
                   [.004,.007,.004],6)
    else:
        b.path(skin,[(x+.128,y,h+.031),(x+.153,y,h-.021),(x+.183,y,h-.048)],
               [.019,.024,.027],8)
        for s in (-1,1):
            b.egg('black',x+.201,y+.016*s,h-.054,.007,.007,.005,6)
        tilt=(.008,0,-.015,.014,0,-.005)[kind]
        b.path('black',[(x+.103+.089*cos(a),y+.097*sin(a),h-.093+tilt*sin(a)**2)
                        for a in (-1.02,-.65,-.32,0,.32,.65,1.02)],
                        [.002,.005,.006,.006,.006,.005,.002],6)
        if kind in (2,5):
            for s in (-1,1):
                b.rod('brass',(x+.165,y+s*.051,h-.107),(x+.188,y+s*.061,h-.069),
                      (.014,.002),7)
        else:
            for s in (-1,1):
                b.rod('bronze',(x-.038,y+s*.121,h+.028),(x-.038,y+s*.157,h+.028),
                      (.049,.045),10)
                b.rod('brass',(x-.038,y+s*.154,h+.028),(x-.038,y+s*.167,h+.028),
                      (.035,.031),10)
                b.rod('teal',(x-.038,y+s*.166,h+.028),(x-.038,y+s*.171,h+.028),
                      .019,8)


def tailoring(b, y, neck, height, kind, cloak):
    """Quilted shoulder panel, braided binding and a layered guild clasp."""
    accent=('teal','brass','teal','leather','brass','bronze')[kind]
    cx,cz=neck-.068,height-.268
    outline=[]
    for j in range(27):
        a=tau*j/26
        q=1+.047*(.9*cos(7*a+.26)+.5*sin(11*a-.18)+.34*cos(4*a-.22))
        outline.append((cx+.252*cos(a)*q,y+.29*sin(a)*q,cz))
    b.path('bronze',outline,.012,6)
    b.path(accent,[(xx,yy,z+.013) for xx,yy,z in outline],.006,5)
    # Follow the folded panel surface from the nape over the left and right shoulders.
    for s in (-1,1):
        for offset in (0,3):
            line=[]
            for i in range(13,3,-1):
                xx,yy,zz=outline[i if s>0 else 26-i]
                line.append((xx+.012,yy,zz-.021-offset*.004+.007*cos(3*i)))
            b.path(cloak if offset else 'leather',line,.013 if offset else .009,6)
        end=outline[6 if s>0 else 20]
        b.rod('brass',(end[0],end[1]-.018*s,cz),(end[0],end[1]+.013*s,cz),
              (.031,.023),8)
    bx=outline[13][0]
    b.rod('leather',(bx+.022,y,cz),(bx-.012,y,cz),(.05,.046),10)
    b.rod('brass',(bx-.011,y,cz),(bx-.02,y,cz),(.041,.036),10)
    b.rod('teal' if kind%2 else 'bottle',(bx-.019,y,cz),(bx-.031,y,cz),(.027,.017),8)


def traveller(b,y,kind,booth_angle=None):
    # Limb joints are given in root space so elbows and fingers land on the bar.
    guest=booth_angle is not None
    start=len(b.v)
    colour=['iron','leather','teal','leather','black','iron'][kind]
    cloak=['leather','clay','iron','bronze','leather','black'][kind]
    skin=['teal','black','bronze','clay','black','leather'][kind]
    if guest:
        colour,cloak,skin={0:('bronze','black','clay'),2:('iron','teal','clay'),
                           5:('leather','clay','teal')}[kind]
    hood=kind in (1,4)
    height=[1.673,1.59,1.595,1.66,1.648,1.656][kind]
    x=[4.164,4.226,4.093,4.209,4.143,4.075][kind]
    neck=x-.036
    actor=({0:7,5:8,2:9}[kind] if guest else
           ([5,3,4].index(kind)+4 if b.side>0 else kind+1))
    shoulders={s:(neck-.047,y+s*.221,height-.319) for s in (-1,1)}
    b.bind(actor,(3.953,y,.974),(neck,y,height-.194),shoulders)
    b.loft(colour,y,[(3.951,.719,.173,.17),(3.941,.751,.212,.207),
                      (3.936,.845,.218,.219),(3.953,.974,.188,.207),
                      (3.966,1.034,.168,.177)],20,.038)
    for s in [-1,1]:
        k=y+s*.189
        xf=4.227+s*(.025 if kind%2 else -.047)
        if guest:
            xf=4.39+s*.062
        b.path('black',[(3.927,y+s*.118,.878),(4.147,k,.878),(4.316,k,.83),
                       (4.33,k,.757),(xf,k,.491)], [.132,.115,.098,.094,.071],12)
        b.loft('iron',k,[(xf-.017,.24,.086,.064),(xf,.303,.089,.078),
                          (xf,.379,.071,.065),(xf+.055,.602,.09,.09)],10)
        b.egg('black',xf+.058,k,.268 if guest else .285,.153,.09,.074)
        b.lathe('bronze',xf+.053,k,[(.57,.092),(.604,.093)],10)
        b.lathe('leather',xf+.027,k,[(.454,.081),(.508,.088)],10)
        b.box('brass',xf+.027,k+s*.083,.482,.061,.015,.044,chamfer=.005)
        b.rod('iron',(4.417,k,.781),(4.448,k,.781),(.071,.049),9)
        b.egg('leather',4.386,k,.781,.053,.097,.105)
    b.motion=1
    b.loft(colour,y,[(3.946,.847,.171,.203),(3.981,1.022,.172,.194),
                      (4.001,1.115,.177,.207),(neck-.076,1.278,.193,.237),
                      (neck-.037,height-.292,.163,.23),(neck,height-.21,.111,.14)],22,.051)
    b.loft('leather',y,[(3.968,.983,.18,.203),(3.995,1.078,.176,.206)],14)
    b.box('brass',3.984,y-.205,1.029,.088,.029,.067,chamfer=.008)
    b.rod(skin,(neck-.029,y,height-.287),(x,y,height-.055),.093)
    for s in (-1,1):
        handz=1.152+(.04 if s==1 and kind%2 else 0)
        elbow=(4.327+s*.048,y+s*(.291+.025*sin(kind)),1.102+s*.036)
        a=shoulders[s]
        # One raised cup, a resting hand on the knee or a guest gesturing across the booth.
        sip=(kind in (2,4) and s==-1) or (kind==0 and guest and s==1)
        lap=(guest or kind in (3,5)) and s==(1 if kind!=0 else -1)
        gesture=guest and not (sip or lap)
        b.motion=(3 if s==b.side else 4) if sip or gesture else 0
        if sip or lap or gesture:
            if sip:
                elbow=(x+.183,y+s*.293,height-.475)
                f=(x+.219,y+s*.109,height-.153)
                b.lathe(['brass','iron','brass','bottle'],x+.235,y+s*.057,
                        [(height-.214,.046),(height-.198,.053),(height-.083,.06),
                         (height-.069,.061),(height-.069,.053)],12)
            elif lap:
                elbow=(3.991,y+s*.285,1.032)
                f=(4.249,y+s*.205,.957)
            else:
                elbow=(4.199,y+s*.301,1.044)
                f=(4.434,y+s*.28,1.195)
            wrist=Vector(f).lerp(Vector(elbow),.22)
            b.path(colour,[a,elbow,wrist],[.105,.085,.065],12)
            b.egg(cloak,*a,.109,.096,.105)
            b.rod('brass',wrist.lerp(Vector(elbow),.18),wrist,(.077,.074))
            b.egg(skin,*f,.075,.056,.057)
            b.path(skin,[(f[0]-.021,f[1],f[2]),(f[0]-.044,f[1]-s*.037,f[2]+.044),
                         (f[0]-.023,f[1]-s*.057,f[2]+.054)],[.027,.021,.013],7)
            b.rod('leather',wrist.lerp(Vector(elbow),.41),wrist.lerp(Vector(elbow),.22),
                  (.081,.076),10)
            for j in range(4):
                xx,yy,zz=f
                zz+=(j-1.5)*.021
                b.path(skin,[(xx+.025,yy,zz),(xx+.069,yy-s*.018,zz+.009),
                             (xx+.079,yy-s*.065,zz+.025 if gesture else zz)],.014,6)
            continue
        f=(4.568,y+s*.159,handz)
        wrist=(4.507,y+s*.197,handz+.003)
        b.path(colour,[a,((a[0]+elbow[0])/2,y+s*.269,(a[2]+elbow[2])/2),
                       elbow,wrist],[.102,.094,.079,.059],12)
        b.egg(cloak,*a,.106,.098,.101)
        b.rod('bronze',(4.467,y+s*.224,handz),wrist,(.075,.07),10)
        b.rod('leather',Vector(wrist).lerp(Vector(elbow),.57),Vector(wrist).lerp(Vector(elbow),.35),
              (.078,.074),10)
        b.egg(skin,*f,.081,.057,.047)
        b.path(skin,[(4.55,y+s*.136,handz),(4.58,y+s*.095,handz+.009),
                     (4.62,y+s*.085,handz-.009)],[.024,.019,.012],7)
        for i in range(3):
            b.path(skin,[(4.579,y+s*(.143+i*.019),handz),(4.643,y+s*(.116+i*.019),handz),
                         (4.666,y+s*(.096+i*.019),handz-.029)],.013,6)
    b.motion=1
    # Layered cowl and fluted mantle, hem behind the stool.
    if hood:
        hem=.144 if kind==1 else .39
        rows=[(3.672,hem,.107,.347),(3.662,hem+.046,.102,.349),(3.659,.546,.096,.319),
              (3.665,.708,.083,.312),(3.719,.868,.119,.292),(3.81,.995,.175,.258),
              (3.848,1.141,.161,.251),(neck-.142,height-.252,.184,.264),
              (neck,height-.195,.127,.176)]
        mantle=[]
        for j,(cx,h,rx,ry) in enumerate(rows):
            ring=[]
            for i in range(58):
                t=tau*i/58
                depth=(.033 if j<6 else .018)*sin(12*t+j*.24)
                drop=(.056 if j<2 else .011)*sin(5*t+.17*j)
                ring.append((cx+cos(t)*(rx+depth),y+sin(t)*(ry+depth),h+drop))
            mantle.append(ring)
        hem_start=len(b.v)
        b.volume(['bronze']+[cloak]*7,mantle)
        # Let only the top of the mantle follow the chest.
        b.motions[hem_start:hem_start+5*58]=[0]*(5*58)
        for i in (23,35):
            b.path('bronze',[ring[i] for ring in mantle],.009,6)
            b.motions[-54:-24]=[0]*30
        b.motion=0
        b.path('brass',mantle[1]+[mantle[1][0]],.006,5)
        b.motion=1
    head_start=len(b.v)
    b.motion=2
    if hood:
        b.loft(cloak,y,[(x-.036,height-.224,.21,.237),(x-.03,height-.095,.218,.195),
                      (x,height+.108,.184,.174),(x+.007,height+.171,.136,.129),
                      (x+.02,height+.203,.044,.046)],28,.044)
        b.egg('black',x+.128,y-.02,height-.014,.084,.128,.164,14)
        b.path('leather',[(x+.135,y-.122,height-.142),(x+.16,y-.123,height+.042),
                            (x+.141,y,height+.158),(x+.16,y+.123,height+.042),(x+.135,y+.122,height-.142)],.024)
    else:
        b.loft(skin,y,[(x+.04,height-.147,.075,.081),(x+.024,height-.091,.113,.102),
                (x,height-.032,.151,.137),(x-.019,height+.059,.16,.141),
                (x-.034,height+.132,.135,.111),(x-.036,height+.163,.063,.06)],18)
        b.egg(skin,x+.103,y,height-.082,.086,.097,.057)
        if kind in (0,3):
            # Twinned trailing head tendrils and neck jewellery
            for s in (-1,1):
                b.path(skin,[(x-.05,y+s*.078,height+.081),(x-.166,y+s*.096,height+.012),
                             (x-.255,y+s*.124,height-.129),(3.801,y+s*.165,1.234),
                             (3.767,y+s*.174,1.071),(3.801,y+s*.15,.983)],
                             [.086,.086,.072,.054,.031,.008],12)
                b.motions[-36:]=[1]*36
                b.rod('brass',(x-.238,y+s*.119,height-.094),(x-.253,y+s*.126,height-.133),.077,12)
        elif kind==5:
            # A fan of broad fins down the nape distinguishes the marsh dwellers.
            for j in range(-4,5):
                v=j/4
                b.path(cloak if j%2 else skin,[(x-.074,y+v*.086,height+.024),
                     (x-.191,y+v*.155,height+.095-.118*v*v),
                     (x-.327+.077*v*v,y+v*.26,height+.229-.268*v*v)],
                     [.065,.056,.005],9)
            for s in (-1,1):
                b.path(skin,[(x+.116,y+s*.065,height-.057),(x+.175,y+s*.108,height-.118),
                        (x+.16,y+s*.136,height-.219)],[.032,.023,.004])
        else:
            for s in (-1,1):
                for j in range(3):
                    b.path('bronze' if kind==2 else 'leather',[(x-.071+j*.065,y+s*.068,height+.09),
                           (x-.118+j*.058,y+s*.142,height+.169),(x-.217+j*.057,y+s*.173,height+.21-j*.027)],
                           [.061,.038,.004],9)
                b.egg('iron',x-.053,y+s*.119,height,.054,.042,.08)
    expression(b,x,y,height,kind,skin,hood)
    # Look toward a companion, a drink or the publican. Keep trailing braids against the back.
    yaw=radians(({0:-24,2:39,5:-44}[kind] if guest else [-22,28,-13,14,-19,-57][kind]))
    pitch=radians([8,14,-3,9,3,-5][kind])
    for i in range(head_start,len(b.v)):
        vx,vy,vz=b.v[i]
        dx,dy,dz=b.side*vx-x,vy-y,vz-height
        factor=min(1,max(0,(dz+.37)/.23))
        a,c=yaw*factor,pitch*factor
        fx=dx*cos(c)+dz*sin(c)
        b.v[i]=(b.side*(x+fx*cos(a)-dy*sin(a)),y+fx*sin(a)+dy*cos(a),
                height+dz*cos(c)-dx*sin(c))
    b.motion=1
    b.loft(cloak,y,[(neck-.046,height-.317,.218,.304),(neck-.068,height-.268,.251,.289),
                     (neck-.055,height-.223,.215,.241),(neck-.036,height-.161,.153,.163)],26,.047)
    tailoring(b,y,neck,height,kind,cloak)
    if not hood:
        b.path('leather',[(3.783,y-.119,1.001),(3.857,y-.079,1.227),
                    (neck-.145,y+.198,height-.269),(neck+.076,y+.224,height-.338)],.038)
        b.box('brass',3.815,y-.07,1.154,.033,.104,.062,chamfer=.01)
    if kind in (2,5):
        for i in range(3):
            b.loft('bronze' if kind==2 else 'leather',y,
                [(3.98+i*.019,1.068+.058*i,.193,.212+i*.009),
                 (4.004+i*.017,1.147+.058*i,.184,.216+i*.01)],16,.027)
    if guest:
        # Rotate the seated figure about the cushion contact, into its own bay.
        t=radians(booth_angle)
        def seated(v):
            vx,vy,vz=v
            r=1.476-(vx*b.side-3.936)
            return (b.side*(4.763+cos(t)*r+sin(t)*(vy-y)),
                    -2.342+sin(t)*r-cos(t)*(vy-y),max(0,vz-.195))
        for i in range(start,len(b.v)):
            b.v[i]=seated(b.v[i])
        b.cast[str(actor)]={k:seated(v) for k,v in b.cast[str(actor)].items()}
    else:
        b.finish('Traveller.%d'%kind)


def publican(b,x,y):
    shoulders={s:(x,y+s*.241,1.376) for s in (-1,1)}
    b.bind(10 if b.side<0 else 11,(x,y,1.076),(x-.114,y-.035,1.635),shoulders,-1)
    b.lathe(['black','bronze','iron','brass','iron','black','brass','iron','bronze'],x,y,
        [(0,.31),(.082,.31),(.161,.171),(.765,.132),(.812,.177),
         (1.047,.111),(1.106,.146),(1.17,.15),(1.406,.227),(1.484,.183)],18)
    b.motions[-72:]=[1]*72
    b.motion=1
    # A service hatch on the inclined breastplate, gauges and flexible conduits.
    b.box('bronze',x-.187,y,1.321,.067,.214,.202,chamfer=.016)
    b.box('black',x-.22,y,1.321,.018,.187,.166,chamfer=.007)
    for i in (-1,1):
        b.rod('brass',(x-.222,y+i*.047,1.354),(x-.242,y+i*.047,1.354),.036,10)
        b.rod('teal' if i==1 else 'bottle',(x-.241,y+i*.047,1.354),
              (x-.247,y+i*.047,1.354),.025,10)
        b.rod('cream',(x-.248,y+i*.047,1.354),(x-.248,y+i*.058,1.37),.004,5)
        b.path('teal' if b.side>0 else 'leather',[(x-.11,y+i*.079,1.136),
                (x-.171,y+i*.125,1.197),(x-.188,y+i*.142,1.31),
                (x-.137,y+i*.11,1.419)],.018,8)
    for i in range(4):
        b.box('brass',x-.232,y,1.253+i*.015,.014,.13,.007)
    b.lathe(['brass','bronze'],x,y,[(1.436,.211),(1.451,.212),(1.467,.202)],18)
    b.rod('black',(x,y,1.448),(x-.134,y-.041,1.695),.068,12)
    b.rod('brass',(x-.044,y-.013,1.51),(x-.09,y-.027,1.602),.086,12)
    xh=x-.156
    b.motion=2
    b.egg('iron',xh,y-.065,1.722,.166,.164,.156,16)
    b.lathe(['bronze','brass','iron','brass'],xh,y-.065,
         [(1.753,.195),(1.788,.196),(1.803,.172),(1.872,.104),(1.891,.046)],18)
    b.rod('brass',(xh+.09,y+.023,1.78),(xh+.158,y+.06,2.02),.012)
    b.egg('red',xh+.158,y+.06,2.02,.022,.022,.022,8)
    b.lathe(['black','brass','bronze'],xh+.158,y+.06,
            [(1.984,.016),(1.995,.017),(1.999,.022),(2.01,.021)],8)
    for j in range(10):
        t=tau*j/10
        b.rod('bronze',(xh+.176*cos(t),y-.065+.176*sin(t),1.796),
              (xh+.096*cos(t),y-.065+.096*sin(t),1.874),(.012,.008),6)
    for j in range(3):
        b.box('black',xh-.134+j*.009,y-.117+j*.003,1.659-j*.015,
              .024,.099-j*.009,.008,angle=.38)
    for s in [-1,1]:
        b.motion=2
        p=(xh-.134+s*.025,y-.117-s*.059,1.722)
        v=(p[0]-.042,p[1]-.016,p[2])
        b.rod('brass',p,v,.046,12)
        b.rod('black',(v[0]+.008,v[1]+.003,v[2]),(v[0]-.008,v[1]-.003,v[2]),.041,12)
        b.motion=5
        b.egg('cyan' if b.side>0 else 'cream',*v,.024,.036,.036,12)
        b.egg('teal' if b.side>0 else 'bottle',v[0]-.02,v[1]-.008,v[2],.009,.021,.021,8)
        b.egg('black',v[0]-.028,v[1]-.011,v[2],.005,.012,.012,8)
        b.egg('cream',v[0]-.031,v[1]-.016,v[2]+.009,.004,.006,.005,6)
        b.motion=2
        b.rod('brass',(xh,y-.065,1.708),(xh,y-.065+s*.171,1.708),.055,12)
        b.rod('iron',(xh,y-.065+s*.169,1.708),(xh,y-.065+s*.182,1.708),.044,10)
        b.rod('bronze',(xh,y-.065+s*.18,1.708),(xh,y-.065+s*.196,1.708),(.035,.021),10)
        b.motion=(3 if s==-b.side else 4) if s==1 else 0
        sh=shoulders[s]
        el=(x-.326,y+s*.336,1.201+s*.078)
        ha=(5.307,y+s*.239,1.241+s*.048)
        for a,c in [(sh,el),(el,ha)]:
            b.rod('brass',a,c,.055,12)
            b.rod('iron',Vector(a).lerp(Vector(c),.183),Vector(a).lerp(Vector(c),.713),(.078,.064),12)
            b.rod('bronze',Vector(a).lerp(Vector(c),.28),Vector(a).lerp(Vector(c),.34),.079,10)
            b.rod('brass',Vector(a).lerp(Vector(c),.62),Vector(a).lerp(Vector(c),.68),.071,10)
            offset=Vector((0,s*.061,-.017))
            b.rod('bronze',Vector(a)+offset,Vector(c)+offset,.019,8)
        b.egg('bronze',*sh,.118,.116,.116,12)
        b.rod('black',sh,(x,sh[1]+.112*s,sh[2]),.083,12)
        b.rod('brass',(x,sh[1]+.104*s,sh[2]),(x,sh[1]+.127*s,sh[2]),(.069,.053),12)
        b.egg('black',*el,.084,.084,.084)
        b.rod('brass',el,(el[0],el[1]+.091*s,el[2]),.054,10)
        b.egg('iron',*ha,.085,.072,.071)
        for i in range(3):
            xx,yy,zz=ha
            yy+=.036*(i-1)
            b.path('brass',[(xx,yy,zz),(xx-.089,yy,zz+.015),(xx-.132,yy,zz-.039)],.016)
            b.rod('iron',(xx-.089,yy-.017,zz+.015),(xx-.089,yy+.017,zz+.015),.022,8)
            b.rod('black',(xx-.13,yy,zz-.035),(xx-.138,yy,zz-.054),(.018,.012),8)
    b.finish('Publican')


def booth(b,rng):
    # Open towards the aisle and the arch, with individual curved seat pads.
    x,y=4.763,-2.342
    def arc(mat, a,beta,ri,ro,lo,hi,n=4):
        rings=[]
        for j in range(n+1):
            t=a+(beta-a)*j/n
            rings.append([(x+r*cos(t),y+r*sin(t),z) for r,z in
                          [(ri,lo),(ri,hi),(ro,hi),(ro,lo)]])
        b.volume(mat,rings,False)
    a0,a1=radians(-143),radians(37)
    arc('iron',a0,a1,1.316,2.079,0,.414,28)
    arc('bronze',a0,a1,1.27,2.09,.329,.411,28)
    arc('amber',a0,a1,1.29,1.33,.268,.302,28)
    arc('iron',a0,a1,1.897,2.086,.393,1.452,28)
    arc('brass',a0,a1,1.825,2.095,1.43,1.476,28)
    for i in range(14):
        a=a0+i*pi/14
        t=a+pi/28
        arc('leather',a+.004,a+.219,1.249,1.866,.395,.545)
        arc('leather',a+.004,a+.219,1.738,1.936,.538,1.439)
        b.egg('bronze',x+1.729*cos(t),y+1.729*sin(t),.949,.031,.031,.031,8)
    b.lathe(['iron','brass','black','bronze','amber','iron','brass','iron'],x,y,
            [(0,.467),(.052,.47),(.102,.16),(.619,.117),(.681,.714),(.708,.76),(.779,.78),(.798,.774),(.806,.745)],28)
    b.lathe(['bronze','brass','black','amber','brass','iron'],x,y,
            [(.806,.17),(.864,.17),(.92,.039),(1.173,.045),(1.322,.188),(1.357,.192),(1.435,.054)],14)
    for j in range(5):
        t=j*tau/5+.02*b.side
        drink(b,rng,x+.534*cos(t),y+.534*sin(t),.806,j!=1)
    if b.side>0:
        traveller(b,0,5,-104)
        traveller(b,0,2,-16)
    else:
        traveller(b,0,0,-99)
    b.finish('Banquette')


def build(ctx):
    specs={i['id']:i for i in ctx.P['parts'][ctx.part]['items']}
    for side in [-1,1]:
        rng=Random(341+side)
        b=Bench(ctx,side)
        counter(b,rng,specs['counters'])
        cellar(b,rng,specs['shelves'])
        seats=specs['stools']
        for y in seats['y']:
            stool(b,seats['x'],y,seats['seatZ'],seats['r'])
        b.finish('Stools')
        for i,y in enumerate(seats['y'][-3:]):
            traveller(b,y,([5,3,4] if side>0 else [0,1,2])[i])
        publican(b,5.97,7.96)
        booth(b,rng)
    ctx.kit.report(ctx.part)
