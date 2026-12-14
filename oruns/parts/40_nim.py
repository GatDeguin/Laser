"""Nim, a hovering station owl. Profile sketches in mm from the wing axle."""
from math import sin, cos, tau, radians, copysign
import bpy
from mathutils import Vector


def power(x, k):
    return copysign(abs(x)**k, x)


class Shell:
    """Ring lofts with a material per band. Give every moving part a real origin."""
    def __init__(self, ctx, origin):
        self.ctx, self.origin = ctx, Vector(origin)
        self.vertices, self.faces, self.keys, self.slots = [], [], {}, []
        self.side = 1

    def loft(self, materials, rows, axis='z', count=24, curve=1, angle=0):
        # (axial distance, transverse center u/v, transverse radii u/v)
        # Sections look towards +Z, -Y or +X. Mirror by reversing face winding.
        colors = materials.split()
        if len(colors) == 1:
            colors *= len(rows)-1
        assert len(rows)-1 == len(colors), (colors, rows)
        start = len(self.vertices)
        c, s = cos(radians(angle)), sin(radians(angle))
        for a, u, v, w, h in rows:
            for i in range(count):
                t = tau*i/count
                x, y = w*power(cos(t),curve), h*power(sin(t),curve)
                p, q = u+c*x-s*y, v+s*x+c*y
                xyz = (p,q,a) if axis == 'z' else (p,-a,q) if axis == 'front' else (a,p,q)
                self.vertices.append((xyz[0]*self.side, xyz[1], xyz[2]))

        def polygon(indices, color):
            self.faces.append(indices if self.side == 1 else indices[::-1])
            self.slots.append(self.keys.setdefault(color, len(self.keys)))
        polygon(tuple(range(start, start+count))[::-1], colors[0])
        for mat in colors:
            for i in range(count):
                a, b = start+i, start+(i+1)%count
                polygon((a,b,b+count,a+count), mat)
            start += count
        polygon(tuple(range(start, start+count)), colors[-1])

    def dial(self, mat, u, v, profile, axis='front', count=24):
        self.loft(mat, [(a,u,v,r,r) for a,r in profile], axis, count)

    def pin(self, x, z, depth, radius=4, mat='brass'):
        self.dial('black '+mat+' '+mat, x,z,
                  [(depth-4,radius+1),(depth,radius+1),(depth+1,radius),
                   (depth+2,radius*.76)], count=10)

    def finish(self, name, pivot):
        mesh = bpy.data.meshes.new(name)
        offset = self.origin - Vector(pivot)
        mesh.from_pydata([offset+Vector(p)*.001 for p in self.vertices], [], self.faces)
        for k in self.keys:
            mesh.materials.append(self.ctx.kit.mat(k))
        mesh.polygons.foreach_set('material_index',self.slots)
        mesh.update()
        mesh.polygons.foreach_set('use_smooth',[True]*len(self.faces))
        mesh.set_sharp_from_angle(angle=radians(42))
        obj = bpy.data.objects.new(name,mesh)
        obj.location = pivot
        self.ctx.col().objects.link(obj)
        self.ctx.kit.adopt(obj)
        print('[nim]', name, 'pivot', tuple(pivot), 'triangles', sum(len(f)-2 for f in self.faces))


def optics(m, ivory):
    # A turned double bezel, recessed aperture, thick enamel iris and black pupil.
    x, z = 94, 233
    m.dial('iron bronze brass brass bronze black iron brass brass black teal teal',
           x, z, [(48,83),(130,94),(147,94),(155,91),(160,87),
                  (160,83),(164,81),(170,81),(175,78),(177,74),
                  (174,71),(178,68),(178,58)], count=48)
    m.dial('black brass teal cyan cyan teal', x,z,
           [(170,62),(181,64),(183,61),(184,57),(187,56),(190,45),(191,40)], count=44)
    # Both eyes aim slightly inward. Two fixed optical glints share their light direction.
    px = x-4
    m.dial('black',px,z+2, [(185,39),(193,39),(199,32),(203,21),(205,8)], count=36)
    m.dial('cream', px-13*m.side, z+17, [(194,9),(203,10),(206.5,8)], count=16)
    m.dial('cyan', px+11*m.side, z-12, [(199,4),(205.8,4)], count=12)
    # Recessed locator screws and dial calibration marks.
    for a in (0,60,120,180,240,300):
        t = radians(a)
        m.pin(x+85*cos(t), z+85*sin(t), 160, 2.9, 'brass')
    for i in range(-4,5):
        a = 14*i
        r = radians(a)
        h = 4 if i%2==0 else 2.5
        m.loft(ivory, [(176,x+68*sin(r),z-68*cos(r),1.3,h),
                       (179,x+68*sin(r),z-68*cos(r),1.3,h)],'front',6,.6,a)


def head(m, ivory):
    # Curved lower jaw, rear shell with inset equatorial seam and crown.
    m.loft(f'black teal iron bronze brass {ivory} {ivory} {ivory} brass iron teal teal brass bronze brass {ivory} {ivory} {ivory} {ivory}',
           [(80,0,0,55,55),(86,0,0,78,70),(94,0,0,94,86),
            (103,0,-1,117,100),(112,0,-3,141,112),(116,0,-3,145,118),
            (138,0,-2,168,135),(170,0,-1,192,150),(204,0,3,209,158),
            (211,0,4,211,159),(214,0,4,207,156),(226,0,5,206,156),
            (271,0,6,205,157),(276,0,6,210,160.5),(288,0,5,209,160),
            (296,0,4,206,157),(328,0,0,186,145),(353,0,-4,150,119),
            (370,0,-9,105,86),(378,0,-12,54,49)], count=40, curve=.82)
    # Narrow center key over the top of the helmet.
    m.loft('bronze brass brass teal teal teal brass bronze',
           [(269,0,-94,25,47),(312,0,-91,33,59),(350,0,-65,41,69),
            (367,0,-49,40,72),(377,0,-32,36,72),(383,0,-19,32,62),
            (387,0,-13,25,40),(389,0,-12,19,32),(390,0,-12,17,29)],count=20)
    # A short curved beak, two separate mandibles.
    m.loft('iron bronze black',
           [(129,0,-161,4,7),(145,0,-161,16,16),(159,0,-154,25,26),
            (169,0,-148,25,28)],count=16,curve=.84)
    m.loft('bronze brass brass brass bronze',
           [(132,0,-183,3,4),(145,0,-186,10,9),(167,0,-176,24,25),
            (183,0,-165,32,34),(193,0,-161,26,24),(199,0,-154,13,16)],
           count=16,curve=.73)
    for m.side in (-1,1):
        optics(m,ivory)
        # Split brow curls upward into the ear feathers, with a dark channel below.
        m.loft(f'bronze brass brass brass brass {ivory} {ivory} brass brass',
               [(2,-145,300,21,6),(18,-144,315,30,13),(48,-139,332,36,15),
                (89,-129,341,46,16),(131,-109,338,56,18),(162,-86,335,57,21),
                (188,-58,351,48,21),(205,-32,376,30,14),(214,-20,394,12,5),
                (216,-17,398,6,2)],'side',16,.77)
        m.loft('bronze teal teal brass',
               [(153,-56,319,47,11),(176,-44,322,56,12),(201,-25,331,43,11),
                (219,-5,356,20,8),(226,6,372,6,3)],'side',12)
        # Side bearing, layered inner cap and three short gill slots.
        m.dial('black bronze brass brass black teal teal brass',
               4,239, [(175,68),(208,73),(216,70),(219,64),(219,56),
                       (216,52),(222,47),(225,41),(225,34)],'side',28)
        m.dial('iron brass bronze cyan',4,239,
               [(222,27),(226,27),(228,23),(228,16),(230,14)],'side',20)
        for a in (45,135,225,315):
            t = radians(a)
            m.dial('iron bronze',4+60*cos(t),239+60*sin(t),
                   [(214,5),(220,5),(221,3.7)],'side',8)
        for i in range(3):
            m.loft('black bronze',[(162,58-i*14,164-i*4,5,15),
                                  (190-i,58-i*14,164-i*4,5,15),
                                  (192-i,58-i*14,164-i*4,4,14)],'side',8,.6,-23)
        # Thin cheek armor wraps beneath each optical barrel.
        m.loft(f'brass {ivory} {ivory} {ivory} brass bronze',
               [(18,-127,153,19,7),(47,-126,142,22,11),(84,-120,133,28,13),
                (125,-104,137,32,14),(156,-84,152,31,15),(177,-62,179,24,9),
                (186,-48,194,15,4)],'side',14,.76)
        m.pin(78,134,148,4,'bronze')
    m.side = 1


def body(m, ivory):
    # Closed turbine throat and alternating stator rings.
    m.dial('black cyan teal brass bronze black brass teal cyan brass bronze black',
           0,0,[(-154,36),(-154,49),(-155,53),(-155,66),(-153,73),(-146,79),
                (-142,79),(-140,84),(-135,85),(-129,85),(-125,90),(-120,91),(-114,88)],
           'z',32)
    for i in range(14):
        t = i*tau/14
        m.loft('iron', [(-155,26*cos(t),26*sin(t),22,2.2),
                        (-151,26*cos(t),26*sin(t),22,2.2)],'z',6,.6,360*i/14)
    m.dial('brass black',0,0,[(-155,13),(-154,16),(-149,16)],'z',16)
    m.loft(f'bronze brass brass teal iron black bronze brass {ivory} {ivory} {ivory} brass iron teal black',
           [(-120,0,0,89,89),(-110,0,0,109,106),(-106,0,0,111,110),
            (-100,0,0,115,114),(-86,0,0,128,128),(-81,0,0,130,130),
            (-77,0,0,129,129),(-74,0,0,137,137),(-67,0,0,143,144),
            (-41,0,2,161,161),(-8,0,4,173,168.5),(26,0,5,171,165),
            (41,0,4,161,156),(47,0,3,146,144),(58,0,0,122,122),(68,0,0,77,77)],
           count=36)
    m.dial('bronze brass black teal iron brass black',
           0,0,[(58,81),(66,83),(72,78),(75,66),(77,55),(84,55),(90,55),(170,55)],'z',28)
    # A narrow spindle continues past the yaw bearing inside the head housing.
    m.dial('iron brass black iron brass',
           0,0,[(162,34),(170,34),(180,31),(184,17),(270,17),(275,14)],'z',16)
    # Teal heart plate and its navigational jewel.
    m.loft('iron bronze brass brass teal teal brass',
           [(-98,0,-116,8,4),(-80,0,-126,24,12),(-54,0,-139,48,15),
            (-36,0,-142,67,19),(-30,0,-141,73,22),(23,0,-130,85,35),
            (38,0,-128,72,27),(49,0,-122,47,23)],count=24,curve=.8)
    m.dial('black brass bronze brass black teal',0,-6,
           [(139,47),(164,44),(168,40),(168,34),(170,31),(170,27),(171,22)], count=28)
    m.loft('brass cyan',[(169,0,-6,13,19),(172,0,-6,12,17),(172.5,0,-6,10,15)],
           'front',4)
    for m.side in (-1,1):
        # Painted feather slashes and paired shoulder mounts.
        for i in range(3):
            x, z, y = 102-6*i, 14-22*i, 134+i
            m.loft('bronze teal', [(y-30,x,z,28,5),(y,x,z,27,5),(y+1,x,z,25,4)],
                   'front',10,.7,30)
        m.dial('black bronze brass iron',0,0,
               [(145,68),(173,65),(181,61),(184,55),(184,48)],'side',24)
        m.dial('black brass bronze',0,0,
               [(168,37),(187,37),(192,33),(195,29)],'side',24)
        m.pin(56,21,160,3.7)
    m.side = 1


def fin(m, ivory):
    # Three swept vanes sliding under a single short shoulder cuff.
    for i in range(3):
        x = 460 - 41*i
        y = -52+40*i
        z = 6-8*i
        m.loft(f'iron bronze {ivory} {ivory} brass teal teal brass',
               [(174,y*.51,z,11,10),(220,y*.79,z,25,16),(247,y,z,27,17),
                (278,y+3,z-6,27,16),(x-76,y+15,z-31,26,13),
                (x-68,y+19,z-34,25,13),(x-48,y+26,z-40,20,12),
                (x-10,y+43,z-45,8,6),(x,y+50,z-43,2,2)],
               'side',16,.76, -8)
    m.loft('black brass bronze brass teal brass',
           [(170,0,0,36,20),(191,0,0,55,23),(203,0,0,63,25),
            (227,0,0,70,25),(232,0,0,73,24),(242,0,0,75,23),(246,0,0,75,21)],
           'side',20,.68)
    # Leading-edge light guide in a protective bronze rail.
    m.loft('bronze',[(220,-56,7,7,8),(250,-73,6,7,11),(286,-72,-1,7,10),
                   (373,-60,-22,6,8),(409,-48,-34,5,6),(430,-29,-39,3,4)],
           'side',10,.73)
    m.loft('cyan',[(252,-77,6,3,4),(285,-77,-1,3,4),
                   (372,-65,-22,3,3),(403,-55,-32,2,2)],'side',8)
    m.dial('black brass bronze teal brass',215,0,
           [(46,18),(62,18),(67,17),(69,14),(70,10),(71,6)],count=20)


def build(ctx):
    core, mask, wings = ctx.P['parts'][ctx.part]['items']
    origin = (0, *wings['pivot'][1:])
    enamel = 'ivory' if 'ivory' in ctx.kit.LIBRARY else 'plaster'
    m = Shell(ctx,origin)
    body(m,enamel)
    m.finish('NimBody',core['center'])
    m = Shell(ctx,origin)
    head(m,enamel)
    m.finish('NimHead',mask['pivot'])
    for sign in (-1,1):
        m = Shell(ctx,origin)
        m.side = sign
        fin(m,enamel)
        m.finish('NimFinL' if sign < 0 else 'NimFinR',(sign*wings['pivot'][0],*origin[1:]))
    ctx.kit.report(ctx.part)
