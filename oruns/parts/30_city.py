"""Dune city. All dimensions are in root space, except for the four flying craft."""
from collections import Counter
from math import sin, cos, pi, tau, exp
from random import Random

import bpy


TRACK_Y, RAIL_Z, GAUGE = 23.60, .325, .44


class District:
    """Batch disjoint architectural solids. Keep individual materials and smooth roof normals."""
    def __init__(self):
        self.points, self.faces, self.colors, self.smooth = [], [], [], []
        self.materials = {}

    def face(self, m, f, smooth=False):
        self.faces.append(f)
        self.colors.append(self.materials.setdefault(m, len(self.materials)))
        self.smooth.append(smooth)

    def row(self, verts):
        j = len(self.points)
        self.points.extend(verts)
        return list(range(j, len(self.points)))

    def loft(self, rows, m, smooth=False):
        old = None
        for i, row in enumerate(rows):
            r = self.row(row)
            if i == 0:
                self.face(m[0] if isinstance(m, list) else m, r[::-1])
            else:
                mat = m[i-1] if isinstance(m, list) else m
                for j in range(len(r)):
                    self.face(mat, (old[j-1], old[j], r[j], r[j-1]), smooth)
            old = r
        self.face(m[-1] if isinstance(m, list) else m, old, smooth)

    def box(self, x, y, z, w, d, h, m, angle=0):
        u, v, a, b = cos(angle)*w/2, sin(angle)*w/2, -sin(angle)*d/2, cos(angle)*d/2
        self.loft([[(x+i*u+j*a, y+i*v+j*b, t) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
                   for t in (z,z+h)], m)

    def lathe(self, x, y, profile, m, n=8, smooth=False):
        circle = [(cos(tau*i/n), sin(tau*i/n)) for i in range(n)]
        self.loft([[(x+r*u, y+r*v, z) for u,v in circle] for z,r in profile], m, smooth)

    def finish(self, ctx, name, origin=(0,0,0)):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.points, [], self.faces)
        for key in self.materials:
            me.materials.append(ctx.kit.mat(key))
        me.polygons.foreach_set('material_index', self.colors)
        me.polygons.foreach_set('use_smooth', self.smooth)
        me.update()
        ob = bpy.data.objects.new(name, me)
        ctx.col().objects.link(ob)
        ob.location = origin
        ctx.kit.adopt(ob)


def balcony(d, p):
    lo, hi = p['y']
    base, top = p['z']
    w = p['x'][1]-p['x'][0]
    d.box(0,(lo+hi)/2,base,w,hi-lo,top-base-.016,'clay')
    for j in range(3):
        for i in range(-6,7):
            d.box(i*w/13, lo+(j+.5)*.8, -.017, w/13-.007,.795,.017,'plaster')
    d.box(0,12.85,-.01,w,.092,.194,'bronze')
    for j in range(-12,13):
        d.box(j*.6,12.85,.18,.596,.1,.042,'sand')
        if not j%3:
            d.box(j*.6,12.85,-.001,.081,.098,.19,'iron')
            d.box(j*.6,12.804,.115,.047,.008,.027,'amber')


def bridge(d, base, stats):
    """Continuous roadbed over a line of real vaults with individual stone voussoirs."""
    y, spring = TRACK_Y, -.89
    def wedge(x, j, radius, outer, depth, m):
        a, b = pi*j/12, pi*(j+1)/12
        shape = [(radius*cos(a),radius*sin(a)), (outer*cos(a),outer*sin(a)),
                 (outer*cos(b),outer*sin(b)), (radius*cos(b),radius*sin(b))]
        d.loft([[(x+u,t,spring+v) for u,v in shape] for t in (y+depth/2,y-depth/2)],m)
    for i in range(-4,5):
        x = i*2.56
        for j in range(12):
            wedge(x,j,.936,1.075,1.12,'sand' if j%3 else 'plaster')
            a,b = pi*j/12,pi*(j+1)/12
            l,r = 1.07*cos(b),1.07*cos(a)
            shape = [(l,spring+1.07*sin(b)),(r,spring+1.07*sin(a)),(r,.25),(l,.25)]
            d.loft([[(x+u,t,v) for u,v in shape] for t in (y+.515,y-.515)], 'ochre')
        for side in (-1,1):
            d.box(x+side*1.175,y,spring,.21,1.03,.25-spring,'ochre')
            d.box(x+side*.873,y-.518,-.051,.225,.05,.237,'clay')
            for k in range(3):
                d.box(x+side*.873,y-.549,-.012+.06*k,.194,.048,.03,'bronze')
        # Central keystone, expansion joints and staggered sand shields.
        d.box(x,y-.55,.039,.191,.101,.215,'plaster')
        d.box(x,y-.601,.09,.097,.019,.122,'bronze')
        for k in range(5):
            d.box(x+(k-2)*.477,y-.56,.32,.465,.11,.128,'sand' if k%2 else 'plaster')
        d.box(x,y-.531,.214,2.55,.09,.038,'bronze')
        stats['viaduct arches'] += 1
    for i in range(-5,5):
        x = (i+.5)*2.56
        d.box(x,y,base,.67,1.12,spring-base,'clay')
        d.box(x,y,spring-.18,.79,1.26,.18,'plaster')
        d.box(x,y-.56,spring-.03,.25,.18,1.28,'plaster')
        d.box(x,y-.49,.29,.089,.09,.16,'bronze')
        d.box(x,y-.49,.45,.075,.075,.048,'amber')
        # Battered pier, dressed footing and recessed service ladder.
        d.loft([[(x+a*w,y-.505+b*r,t) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
                for t,w,r in ((base,.426,.469),(-3.62,.341,.312),(-1.044,.23,.193))],'ochre')
        d.box(x,y-.64,-3.671,.776,.465,.156,'plaster')
        d.box(x,y-.66,-.773,.186,.047,.989,'bronze')
        d.box(x,y-.69,-.656,.135,.042,.769,'iron')
        for k in range(6):
            d.box(x,y-.717,-.631+k*.125,.136,.031,.025,'plaster')
        d.box(x,y-.715,.025,.081,.021,.034,'amber')
        for a in (-1,1):
            d.box(x+a*.177,y-.823,-3.491,.073,.11,2.432,'bronze')
            d.box(x+a*.176,y-.83,-1.4,.11,.139,.106,'sand')
            d.box(x+a*.176,y-.83,-2.93,.11,.139,.106,'sand')
        d.box(x,y-.519,.315,.212,.203,.109,'bronze')
        stats['pier service panels'] += 1
    # Flush running rails set into the stone deck. The shoes sit at deck level.
    d.box(0,y,.247,24,GAUGE-.062,RAIL_Z-.247,'sand')
    for s in (-1,1):
        d.box(0,y+s*GAUGE/2,.247,24,.062,RAIL_Z-.247,'iron')
        d.box(0,y+s*.4155,.247,24,.329,RAIL_Z-.247,'sand')
        d.box(0,y+s*.51,.324,24,.076,.085,'plaster')
        d.box(12*s,y,base,1.58,2.1,.31-base,'clay')


def township(d, p, lanes, stats):
    rng = Random(9993)
    U, pick = rng.uniform, rng.choice
    floor = p['z'][0]
    d.box(0,49,floor,130,72,.22,'distant')
    base = floor+.19
    bridge(d,base,stats)

    def roof(x,y,z,r,h,m,n=10,steps=4):
        rings = [(z+h*sin(i*1.45/steps),r*cos(i*1.45/steps)) for i in range(steps+1)]
        d.lathe(x,y,rings,m,n,True)
        stats['domes'] += 1

    def slit(x,y,z,w,h,a=0,glow=True):
        # Inset panes at facade scale. Side walls remain fully modelled.
        u,v = cos(a)*w*.5,sin(a)*w*.5
        mat = pick(['amber','amber','amber','cream']) if glow else 'iron'
        d.face(mat,d.row([(x-u,y-v,z),(x+u,y+v,z),(x+u,y+v,z+h),(x-u,y-v,z+h)]))
        stats['lit panes'] += int(glow)

    def tower(x,y,z,w,top):
        a = top-z
        pattern = [(0,1),(.24,.89),(.26,1.07),(.3,1.06),(.32,.67),(.62,.56),
                   (.63,.73),(.66,.72),(.68,.48),(.83,.36),(.85,.23),(.86,.09),(1,.034)]
        d.lathe(x,y,[(z+a*t,w*r) for t,r in pattern],
                ['clay','bronze','plaster','sand','ochre','bronze','sand','bronze',
                 'plaster','bronze','sand','iron'],12)
        for j in range(6):
            ang = j*pi/3
            u,v = cos(ang),sin(ang)
            d.box(x+w*.625*u,y+w*.625*v,z+.295*a,w*.19,w*.18,.289*a,'plaster',ang)
            d.box(x+w*.63*u,y+w*.63*v,z+.587*a,w*.08,w*.09,.019*a,'amber',ang)
        stats['towers'] += 1

    # Closest drum roofs, the court of the two beacon towers and satellite observatories.
    courts = [(5.25,18.4,.02,1.36),(-6.65,25.95,.44,1.43),
              (-7.56,36,1.05,1.98),(10.29,49,1.86,2.39),
              (6.46,35.7,1.23,1.64),(14.2,52,2.82,1.94),(-13.1,52,.85,2.04),
              (4.37,42.1,.01,1.43),(-3.7,46,-.75,1.36),(-1.38,58,-.25,1.11)]
    for j,(x,y,z,r) in enumerate(courts):
        n = 28
        d.lathe(x,y,[(base,r*1.19),(z-r*.81,r*1.06),(z-r*.72,r*1.14),
                     (z-r*.64,r*1.14),(z-r*.62,r),(z,r),(z+r*.025,r*1.05),(z+r*.085,r*1.04)],
                ['clay','bronze','plaster','sand','ochre','bronze','sand'],n)
        for i in range(n):
            a = (i+.5)*tau/n
            u,v = sin(a),-cos(a)
            # Shadowed lancet reveals and a slender amber inset.
            xx,yy = x+r*.999*u,y+r*.999*v
            if j<5 and (v<.35 or j==0):
                # Deep reveals, sandstone window sills and tiered solar baffles.
                arch = [(-.061,-.57),(.061,-.57)] + [
                    (.061*cos(k*pi/6),-.235+.079*sin(k*pi/6)) for k in range(7)]
                d.loft([[(xx+r*(t*u-v*w), yy+r*(t*v+u*w), z+r*h) for w,h in arch]
                        for t in (-.019,.019)],'iron')
                def trim(t,h,w,b,height,m):
                    d.box(xx+r*t*u,yy+r*t*v,z+r*h,w*r,b*r,height*r,m,a)
                trim(.018,-.58,.158,.077,.03,'sand')
                trim(.045,-.154,.188,.121,.029,'bronze')
                trim(.035,-.105,.18,.093,.022,'sand')
                trim(.019,-.392,.119,.019,.015,'bronze')
                trim(.017,-.026,.203,.053,.016,'bronze')
                if i%2:
                    trim(.091,-1.347,.19,.078,.48,'clay')
                    trim(.128,-1.275,.139,.031,.31,'iron')
                    for q in range(4):
                        trim(.148,-1.222+.065*q,.146,.041,.02,'bronze')
                stats['lancets'] += 1
            else:
                d.box(xx,yy,z-r*.57,.117*r,.038*r,.37*r,'iron',a)
            if rng.random() < .69:
                slit(xx+.02*r*u, yy+.02*r*v, z-.49*r,.064*r,.22*r,a)
            if not i%2:
                d.box(x+r*1.05*u,y+r*1.05*v,z-1.83*r,.13*r,.18*r,1.15*r,'plaster',a)
        roof(x,y,z+.082*r,.974*r,.51*r,pick(['sand','sand','plaster']),n,7)
        d.lathe(x,y,[(z+.582*r,.074*r),(z+.65*r,.052*r),(z+.76*r,.009*r)],'bronze')
        if j in (2,3):
            tower(x,y,z+.51*r,.21*r,1.7+.075*y)
        elif j in (4,8,9):
            tower(x,y,z+.51*r,.19*r,z+2.41*r)
    for x,y,cap,r in [(-9,39,3.63,.31),(-9.57,41.7,3.1,.26),(6,47,4.26,.37),
                      (8.2,50,4.96,.39),(8.81,47,3.72,.29),(12.1,47,4.25,.28),
                      (-3.52,39,1.94,.26),(1.03,37,.99,.23)]:
        d.lathe(x,y,[(base,2.8*r),(-.63,2*r),(-.34,1.58*r)],'clay')
        tower(x,y,-.36,r,cap)

    def dwelling(x,y,w,b,z,detail):
        m = pick(['ochre','clay','plaster','sand','plaster']) if y<57 else pick(['distant','ochre','haze'])
        d.box(x,y,base,w,b,z-base,m)
        stats['dwellings'] += 1
        if detail:
            d.box(x,y,z-.14,w+.081,b+.08,.14,'plaster' if y<47 else 'haze')
            d.box(x+.19*w,y+.09*b,z-.015,.52*w,.65*b,.3*w,m)
            if rng.random()<.72:
                roof(x+.19*w,y+.09*b,z+.277*w,.255*w,.182*w,pick(['sand',m]),8,3)
            if rng.random()<.53:
                xx,yy = x-.279*w,y-.171*b
                d.lathe(xx,yy,[(z-.02,.086*w),(z+.31*w,.075*w),(z+.33*w,.11*w),
                               (z+.38*w,.11*w)],pick(['iron','bronze','clay']),6)
                stats['vents'] += 1
                if rng.random()<.35:
                    d.lathe(xx,yy,[(z+.37*w,.029*w),(z+.69*w,.015*w)],'iron',5)
                    dish = [[(xx+rr*w*cos(a), yy+rr*w*sin(a)*.66+d0*w,
                              z+w*(.65+rr*sin(a)*.75-d0*.6)) for a in [i*tau/9 for i in range(9)]]
                            for rr,d0 in [(.031,0),(.172,-.049),(.161,-.062),(.02,-.015)]]
                    d.loft(dish,['bronze','sand','iron'])
                    stats['dishes'] += 1
            for k in range(4):
                slit(x+w*(k-1.5)*.2,y-.5*b-.01,z-.52,.067*w,.201,glow=rng.random()<.52)
            for s in (-1,1):
                slit(x+s*(.5*w+.01),y,z-.52,.08*w,.18,s*pi/2,glow=rng.random()<.65)
            if rng.random()<.2:
                d.box(x+.21*w,y+.08*b,z+.25*w,.035,.035,U(.49,1.12),'bronze')
        elif rng.random()<.55:
            roof(x,y,z-.007,.36*min(w,b),.22*w,m,7,2)
        else:
            d.box(x-.16*w,y,z-.014,.56*w,.58*b,.18*w,m)
        for k in range(3):
            slit(x+w*(k-1)*.25,y-.5*b-.011,z-(.87 if detail else .35),.091,.142,glow=rng.random()<.57)
        if y<32 and abs(x)<18:
            # Awnings and vent cabinets orient toward the central ravine.
            s = -1 if x>0 else 1
            front, side = y-.5*b, x+s*.5*w
            height = .87 if detail else .35
            panel = 'sand' if int(y+x)%3 else 'ochre'
            for k in range(3):
                d.box(x+w*(k-1)*.25,front,z-height-.038,.148,.013,.213,'iron')
            d.box(x,front-.073,z-height+.197,.79*w,.166,.055,panel)
            d.box(x,front-.021,z-height-.101,.74*w,.08,.057,'bronze')
            d.box(x,y,z-1.249,w+.112,b+.105,.106,'plaster')
            d.box(x,y,z-3.271,w+.087,b+.082,.114,'clay')
            # Two bands of inward-facing louvers with oxidized service panels below.
            d.box(side+s*.018,y-.161*b,z-1.03,.062,.517*b,.391,'iron')
            for k in range(4):
                d.box(side+s*.061,y-.161*b,z-.995+.093*k,.133,.536*b,.041,panel)
            d.box(side+s*.023,y+.278*b,z-2.678,.073,.258*b,1.277,'bronze')
            d.box(side+s*.068,y+.278*b,z-2.53,.03,.199*b,.975,'clay')
            d.box(side+s*.087,y+.317*b,z-1.76,.018,.081,.038,'amber')
            d.box(side+s*.031,y-.42*b,z-3.19,.137,.15,1.959,panel)
            if detail:
                d.box(x+.19*w,y-.239*b,z+.081*w,.389*w,.034,.124*w,'iron')
                for k in range(3):
                    d.box(x+.19*w,y-.25*b,z+(.095+.043*k)*w,.42*w,.089,.02,panel)
            stats['vent cabinets'] += 1

    for row in range(25):
        y0 = 15.11+2.81*row
        # A saddle in the valley between the two dense, stepped high quarters.
        for i in range(-17,18):
            y = y0+U(-.21,.21)
            x = 2.26*i+U(-.17,.17)+.87*(row%2)
            if abs(x)/y > .46 or abs(y-23.6)<1.87:
                continue
            if any((x-u)**2+(y-v)**2<(r+.77)**2 for u,v,_,r in courts):
                continue
            if any(abs(x-u)<2.08 and abs(y-v)<1.7 for u,v,_ in lanes):
                continue
            q = x/y
            right = exp(-((q-.242)/.119)**2-((y-49)/23)**2)
            left = exp(-((q+.264)/.087)**2-((y-38)/15)**2)
            fall = max(0,(y-42)/42)
            z = -2.78+.014*y+right*4.26+left*2.96+fall*2.21+U(-.76,.51)
            dwelling(x,y,U(1.38,1.95),U(1.65,2.24),z,abs(q)<.343)
    for j in range(16):
        y = 15.49+4.44*j
        for i in range(-13,14):
            x = i*4.67+U(-.44,.44)
            if abs(x) > .46*y+1.9:
                dwelling(x,y,U(2.7,3.76),U(2.46,3.86),U(-1,3.3),False)


def badlands(d, p, stats):
    rng = Random(4282)
    U = rng.uniform
    floor = p['z'][0]
    d.box(0,115,floor,256,80,16.01,'distant')
    # Scalloped volcanic mesas. One sequence of erosion channels per cliff.
    def butte(x,y,w,b,h,m,n):
        p = [(cos(i*tau/n),sin(i*tau/n),U(.87,1.06),U(-.46,.26)) for i in range(n)]
        rows = []
        for z,r in [(-12,1),(-.12*h,.92),(.29*h,.81),(.56*h,.68),(.59*h,.65),
                    (.66*h,.62),(.78*h,.60),(.93*h,.594),(.985*h,.59),(h,.568)]:
            rows.append([(x+u*w*(r*t+U(-.008,.008)),y+v*b*(r*t+U(-.012,.012)),z+j)
                         for u,v,t,j in p])
        d.loft(rows,[m,m,m,'haze',m,m,'distant',m,'haze'])
        stats['buttes'] += 1
    for i in range(-5,6):
        butte(i*20,132+U(-4,4),U(16,23),U(12,16),U(4.3,7.76),'haze',31)
    butte(7.7,104,18,14,10.06,'distant',82)
    butte(22.9,106,14,10.2,9.38,'distant',55)
    for i in range(-5,6):
        if i not in (0,1):
            butte(21*i,100+U(-5,5),19,11,U(3,5.3) if i==-1 else U(6.3,14),'distant',26)
    for i in range(14):
        butte(U(-5,17),U(89,94),U(1.4,3.4),U(2.1,4.6),U(2.4,6.3),'distant',12)


def courier(ctx, i, origin):
    d = District()
    sign = 1 if i%2 else -1
    color = ['bronze','iron','clay','bronze'][i]
    # Pointed prow, wide auxiliary float pods and raised passenger canopy.
    def shell(x,y,z,w,b,h,m):
        corners = [(-.93,-.61),(-.46,-1),(.4,-.81),(1,-.19),(1,.19),(.4,.81),(-.46,1),(-.93,.61)]
        d.loft([[(sign*(x+w*u*r),y+b*v*r,z+h*t) for u,v in corners[::sign]]
                for r,t in [(.67,-1),(1,0),(.7,1)]],m)
    shell(0,0,0,.504,.157,.089,color)
    shell(-.05,0,.093,.23,.132,.069,'iron')
    shell(-.055,0,.142,.147,.11,.041,'bronze')
    for s in (-1,1):
        d.box(-.155*sign,s*.154,-.018,.13,.178,.036,'iron')
        shell(-.208,s*.212,-.005,.302,.048,.038,'iron')
        d.box(-.476*sign,s*.212,-.025,.036,.061,.038,'cyan' if i%2 else 'amber')
        d.box(-.032*sign,s*.128,.083,.164,.016,.018,'amber')
    if i in (1,2):
        d.loft([[(sign*x,y,z) for x,y in [(-.29,-.02),(-.11,-.02),(-.11,.02),(-.29,.02)][::sign]]
                if z==.04 else [(sign*x,y,z) for x,y in [(-.28,-.009),(-.265,-.009),
                                (-.265,.009),(-.28,.009)][::sign]] for z in (.04,.268)],'sand')
        for j in (-1,0,1):
            d.box(j*.15,0,-.138,.132,.16,.094,'bronze')
    else:
        shell(.019,0,-.085,.256,.118,.048,'clay')
        d.box(-.144*sign,0,.137,.025,.022,.085,'bronze')
    assert all(abs(x)<=.55 and abs(y)<=.30 and abs(z)<=.30 for x,y,z in d.points)
    d.finish(ctx,f'Skiff{i+1:02}',origin)


def express(ctx, city, stats):
    """Two driving cabs, one saloon and two flexible gangways on a common X axis."""
    d = District()

    # A swept belt runs the length of both flanks and climbs around the nose.
    def shell(stations, cab=False):
        prev = None
        for x, width, floor, top in stations:
            side = [(.235,.00),(.307,.039),(.345,.132),(.35,.221),(.35,.264),
                    (.35,.323),(.35,.422),(.35,.829),(.339,.875),(.31,.931),
                    (.257,.974),(.163,1)]
            profile = side + [(-u,t) for u,t in reversed(side)]
            ring = d.row([(x,u*width,floor+t*(top-floor)) for u,t in profile])
            if prev is None:
                d.face('bronze',ring[::-1])
            else:
                colors = ['bronze','iron','bronze','sand','cyan','plaster',
                          'iron','bronze','sand','sand','plaster']
                belt = colors+['sand']+colors[::-1]+['iron']
                for i,m in enumerate(belt):
                    j = (i+1)%len(ring)
                    if cab and min(abs(x),abs(d.points[prev[i]][0]))>=2.16 and i in (6,16):
                        m = 'amber'
                    d.face(m,(prev[i],prev[j],ring[j],ring[i]))
            prev = ring
        d.face('bronze',prev)

    # Recessed glazing inside a bright lip, bevel and dark rubber gasket.
    def window(x,s,w,door):
        h = .241 if not door else .209
        z = .971 if not door else .988
        prev = None
        for depth,inset,m in ((.348,0,'iron'),(.368,0,'bronze'),(.38,.009,'sand'),
                              (.38,.018,'bronze'),(.371,.024,'iron')):
            r = .048-inset
            ring = d.row([(x+a*(w/2-.048)+r*cos(k*pi/2+i*pi/4),s*depth,
                           z+b*(h/2-.048)+r*sin(k*pi/2+i*pi/4))
                          for k,(a,b) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
                          for i in range(3)][::-s])
            if prev is None:
                d.face('iron',ring[::-1])
            else:
                for j in range(len(ring)):
                    d.face(m,(prev[j-1],prev[j],ring[j],ring[j-1]))
            prev = ring
        d.face('cream',prev)
        stats['train windows'] += 1

    def truck(x):
        d.box(x,0,.412,.43,.535,.112,'iron')
        for s in (-1,1):
            d.box(x,s*GAUGE/2,RAIL_Z,.381,.062,.092,'bronze')
            d.box(x,s*.276,.389,.401,.048,.063,'iron')
            for offset in (-.117,.117):
                d.loft([[(x+offset+r*cos(i*pi/6),s*t,.423+r*sin(i*pi/6))
                         for i in range(12)[::-s]]
                        for t,r in ((.251,.092),(.304,.092),(.32,.077),(.32,.039),(.334,.032))],
                       ['iron','bronze','iron','bronze'])
        stats['train trucks'] += 1

    shell([(-.88,.92,.515,1.196),(-.842,1,.475,1.277),
           (.842,1,.475,1.277),(.88,.92,.515,1.196)])
    for end in (-1,1):
        # Driving cabs taper in width and height toward round, paired lamps.
        stations = [(.99,.92,.515,1.196),(1.028,1,.475,1.277),(2.16,1,.475,1.277),
                    (2.267,.982,.475,1.24),(2.412,.924,.478,1.133),
                    (2.592,.768,.492,.926),(2.687,.62,.523,.856),(2.736,.41,.588,.781)]
        shell([(end*x,w,z,t) for x,w,z,t in stations[::end]],True)
        for s in (-1,1):
            d.loft([[(end*t,s*.083+r*cos(i*pi/8),.682+r*sin(i*pi/8))
                     for i in range(16)[::end]]
                    for t,r in ((2.706,.075),(2.744,.075),(2.754,.062),(2.754,.048),(2.76,.042))],
                   ['iron','bronze','sand','cream'])
        # Folded rubber bellows and the low coupling bar between coaches.
        d.box(end*.935,0,.484,.151,.256,.112,'bronze')
        folds = [(.87,.26),(.881,.305),(.981,.305),(1,.26)]
        d.loft([[(end*x,y,z) for y,z in [(-r,.579),(r,.579),(r,1.077),
                  (r-.082,1.154),(.082-r,1.154),(-r,1.077)][::end]] for x,r in folds],'iron')
        for k in range(4):
            d.box(end*(.891+k*.029),0,.565,.014,.639,.561,'bronze')
            d.box(end*(.891+k*.029),0,1.124,.014,.475,.047,'bronze')

    for end in (-1,0,1):
        cx = end*1.594
        truck(cx-.448 if not end else end*1.278)
        truck(cx+.448 if not end else end*2.19)
        # Raised vent cowls, louvred machinery wells and paired roof conduits.
        length = .836 if not end else .572
        d.loft([[(cx+x*w,y*b,z) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]
                for z,w,b in ((1.24,length,.19),(1.288,length-.055,.17),
                              (1.339,length-.155,.13))],['bronze','plaster'])
        d.box(cx,0,1.336,.62,.222,.012,'iron')
        for k in range(10):
            d.box(cx+(k-4.5)*.062,0,1.347,.024,.224,.013,'bronze')
        for s in (-1,1):
            d.box(cx,s*.222,1.24,length*1.71,.038,.043,'bronze')
            # Sliding doors sit between uninterrupted blue guide strips.
            for side in ((-1,1) if not end else (-end,)):
                x = cx+side*(.683 if not end else .421)
                d.box(x,s*.354,.579,.247,.017,.568,'bronze')
                d.box(x,s*.363,.594,.217,.01,.535,'plaster')
                d.box(x,s*.369,.691,.215,.01,.042,'cyan')
                d.box(x+side*.074,s*.37,.763,.016,.012,.085,'iron')
                window(x,s,.176,True)
            for k in range(4):
                x = (k-1.5)*.262 if not end else end*(1.422+k*.207)
                window(x,s,.229 if not end else .188,False)
                d.box(x,.352*s,.563,.153,.018,.038,'bronze')
            for side in (-1,1):
                d.box(cx+side*(.789 if not end else .494),s*.348,1.149,.078,.022,.034,'amber')
        stats['train cars'] += 1

    bounds = [(round(min(a),7),round(max(a),7)) for a in zip(*d.points)]
    assert bounds == [(-2.76,2.76),(-.38,.38),(.325,1.36)], bounds
    # Conservatively test every static face against the full swept box, including
    # the two extreme poses. Allow contact at the rail plane only.
    reach = bounds[0][1]+8.25
    assert reach <= 22.1/2
    gap = float('inf')
    for face in city.faces:
        xx,yy,zz = zip(*(city.points[j] for j in face))
        if max(zz)<=RAIL_Z+1e-7 or min(zz)>=bounds[2][1] or max(xx)<-reach or min(xx)>reach:
            continue
        gap = min(gap,max(min(yy)-TRACK_Y-.38,TRACK_Y-.38-max(yy)))
    assert gap>0, gap
    triangles = sum(len(face)-2 for face in d.faces)
    print(f'[train] {triangles} triangles, sweep +/-{reach:.3f}, side gap {gap:.4f}, '
          f'abutment gap {12-.79-reach:.3f}, track contact z={RAIL_Z}')
    d.finish(ctx,'Train',(0,TRACK_Y,0))


def build(ctx):
    spec = {i['id']:i for i in ctx.P['parts'][ctx.part]['items']}
    lanes = [(a*y,y,ctx.P['stations']['eye']+b*y)
             for (a,b),y in zip(spec['ships']['ratios'],(20,27,34,41))]
    stats = Counter()
    d = District()
    balcony(d,spec['terrace'])
    township(d,spec['city'],lanes,stats)
    badlands(d,spec['mesas'],stats)
    d.finish(ctx,'Observatories of Orun')
    express(ctx,d,stats)
    for i,origin in enumerate(lanes):
        courier(ctx,i,origin)
        stats['skiffs'] += 1
    print('[city]',dict(stats),'lanes:',lanes)
    ctx.kit.report(ctx.part)
