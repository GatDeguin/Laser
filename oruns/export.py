"""Export evaluated meshes, section batches, per-corner UVs and ray-tested vertex occlusion.
Run after build.py through tools/bl.py --extra export.py -- --views none.
"""
import sys, os, json, struct, time, math
import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import kit
from pathlib import Path
from collections import defaultdict
base=Path(kit.HERE)
scene=bpy.context.scene
spec=kit.P
cfg=json.loads((base/'web.json').read_text(encoding='utf8'))
out=base/cfg['file']
scene.render.resolution_x,scene.render.resolution_y=1600,900
scene.render.resolution_percentage=100
scene.cycles.samples=12
scene.render.image_settings.file_format='PNG'
scene.world=scene.world or bpy.data.worlds.new('Atardecer')
scene.world.use_nodes=True
bg=next(x for x in scene.world.node_tree.nodes if x.type=='BACKGROUND')
bg.inputs[0].default_value=(.96,.43,.215,1)
bg.inputs[1].default_value=.77
cam=bpy.data.cameras.new("Ojos")
cam.lens=22.78
cam.clip_end=550
obj=bpy.data.objects.new('POV',cam)
scene.collection.objects.link(obj)
obj.location=(0,0,1.7)
obj.rotation_euler=(math.pi*.5,0,0)
scene.camera=obj
def addlight(name,where,rgb,energy,radius,sun=False):
    lamp=bpy.data.lights.new(name,'SUN' if sun else 'POINT')
    lamp.color=rgb
    lamp.energy=energy
    if not sun: lamp.shadow_soft_size=radius
    ob=bpy.data.objects.new(name,lamp)
    scene.collection.objects.link(ob)
    ob.location=where
    if sun: ob.rotation_euler=Vector((.17,-1,-.095)).to_track_quat('-Z','Y').to_euler()
addlight("Sol",(-10,55,9),(1,.59,.31),5,0,True)
for x,y,z in spec['parts']['10_hall']['items'][3]['positions']:
    addlight('Farol',(x,y,z-.4),(1,.38,.109),94,.47)
for s in (-1,1):
    for y in (2,5,8):
        addlight('Barra',(s*5.37,y,1.92),(1,.46,.14),65,.42)
    addlight('Neón',(s*5.7,8.2,3),(.11,.82,1),93,.43)
addlight('Bóveda',(0,2,3.8),(.53,.63,.8),135,2)
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'out/Orun.blend'),compress=True)
t=time.time()
dg=bpy.context.evaluated_depsgraph_get()
dg.update()
groups=defaultdict(lambda:defaultdict(list))
summary={}
cast={}
def attr(seq,name,count,dtype=np.float32):
    dest=np.empty(len(seq)*count,dtype=dtype)
    seq.foreach_get(name,dest)
    return dest.reshape(-1,count)
def axis(a):
    return np.column_stack((a[:,0],a[:,2],-a[:,1])).astype(np.float32)
def batch(section):
    cnt=0
    meshes=0
    for ob in bpy.data.collections[section].all_objects:
        if ob.type!='MESH':continue
        ev=ob.evaluated_get(dg)
        me=ev.to_mesh()
        me.calc_loop_triangles()
        if len(me.loop_triangles)==0:
            ev.to_mesh_clear()
            continue
        key=ob.name if ob.name.startswith(('Skiff','Train','Nim')) else section
        if ob.get('cast'):cast.update(json.loads(ob['cast']))
        rig=np.zeros((len(me.vertices),2),np.float32)
        for column,tag in enumerate(('actor','motion')):
            if tag in me.attributes:rig[:,column]=attr(me.attributes[tag].data,'value',1).ravel()
        world=np.array(ob.matrix_world,dtype=np.float32)
        R=world[:3,:3]
        pos=attr(me.vertices,'co',3)@R.T+world[:3,3]
        tris=attr(me.loop_triangles,'vertices',3,np.int32)
        loops=attr(me.loop_triangles,'loops',3,np.int32)
        mi=attr(me.loop_triangles,'material_index',1,np.int32).ravel()
        normals=attr(me.corner_normals,'vector',3)@np.linalg.inv(R)
        normals/=np.maximum(1.e-8,np.linalg.norm(normals,axis=1,keepdims=True))
        if np.linalg.det(R)<0: tris=tris[:,::-1];loops=loops[:,::-1]
        origin=axis(pos)
        corners=axis(normals)
        for slot in np.unique(mi):
            role=me.materials[slot].name.removeprefix('kit_') if slot<len(me.materials) and me.materials[slot] else 'iron'
            mask=mi==slot
            xyz=origin[tris[mask].ravel()]
            normals3=corners[loops[mask].ravel()]
            groups[key][role].append(np.column_stack((xyz,normals3,rig[tris[mask].ravel()])))
        cnt+=len(tris);meshes+=1
        ev.to_mesh_clear()
    summary[section]={'objects':meshes,'triangles':cnt}
    print('[web]',section,summary[section],flush=True)
for name in spec['parts']:
    if name in bpy.data.collections:batch(name)
gltf={'asset':{'version':'2.0','generator':'Orun / Blender '+bpy.app.version_string},'scene':0,'scenes':[{'nodes':[0]}],
    'nodes':[{'name':'ORUN','children':[]}],'materials':[],'meshes':[],'accessors':[],'bufferViews':[],'buffers':[{}]}
gltf['nodes'][0]['extras']={'cast':cast}
print('[web] cast',list(cast.keys()))
buf=bytearray()
def pack(data,typ,component=5126,norm=False,bounds=False):
    while len(buf)%4:buf.append(0)
    block={'buffer':0,'byteOffset':len(buf),'byteLength':data.nbytes}
    access={'bufferView':len(gltf['bufferViews']),'componentType':component,'count':len(data),'type':typ}
    if bounds:access.update(min=data.min(axis=0).tolist(),max=data.max(axis=0).tolist())
    if norm:access['normalized']=True
    gltf['accessors'].append(access)
    gltf['bufferViews'].append(block)
    buf.extend(data.tobytes())
    return len(gltf['accessors'])-1
roles={}
def material(role):
    if role not in roles:
        m=kit.LIBRARY.get(role,kit.LIBRARY['iron'])
        roles[role]=len(gltf['materials'])
        record={'name':role,'doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':list(kit.srgb(m['base'])),'metallicFactor':m.get('metallic',.5),'roughnessFactor':m.get('rough',.55)}}
        if m.get('emission'):
            record['emissiveFactor']=list(kit.srgb(m['emission']))[:3]
            record['extensions']={'KHR_materials_emissive_strength':{'emissiveStrength':m['emission_strength']}}
            gltf['extensionsUsed']=['KHR_materials_emissive_strength']
        gltf['materials'].append(record)
    return roles[role]
geo={k:{r:np.concatenate(data) for r,data in v.items()} for k,v in groups.items()}
occlude=int(os.environ.get('AO_RAYS',6))
if occlude:
    points=np.concatenate([a[:,:3] for k,d in geo.items() if k.startswith(('10','20','30')) for a in d.values()])
    bvh=BVHTree.FromPolygons(points.tolist(),np.arange(len(points)).reshape(-1,3).tolist(),all_triangles=True)
    print('[web] occlusion',len(points)//3,flush=True)
    rays=[Vector((math.cos(i*2.4),math.sin(i*2.4),2*((i+.5)/occlude)-1)).normalized() for i in range(occlude)]
sun=Vector((-.171,.083,-1)).normalized()
def ao(a):
    p=Vector(a[:3]);n=Vector(a[3:6])
    p+=n*.005
    light=0
    for ray in rays:
        vec=ray if n.dot(ray)>0 else -ray
        radius=2.75 if p.z<-10.61 else .72
        d=bvh.ray_cast(p,vec,radius)[3]
        light+=min(1,d/radius) if d is not None else 1
    return (int(255*(.25+.75*light/occlude)),255 if bvh.ray_cast(p,sun,140)[0] is None else 0)
for k,sub in geo.items():
    node={'name':k,'mesh':len(gltf['meshes'])}
    gltf['nodes'][0]['children'].append(len(gltf['nodes']))
    gltf['nodes'].append(node)
    primitives=[]
    gltf['meshes'].append({'name':k,'primitives':primitives})
    for role,arr in sub.items():
        tri=arr[:,:3].reshape(-1,3,3)
        faces=np.abs(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])).argmax(axis=1).repeat(3)
        u=np.where(faces==0,arr[:,2],arr[:,0])
        v=np.where(faces==1,arr[:,2],arr[:,1])
        scale=.38 if role in ['sand','ochre','plaster','clay','floor'] else .81
        data,indices=np.unique(np.column_stack((arr,u*scale,v*scale)).round(5),return_inverse=True,axis=0)
        indices=indices.reshape(-1)
        if not np.isfinite(data).all():raise ValueError(k+' '+role)
        attrs={'POSITION':pack(data[:,:3],'VEC3',bounds=True),'NORMAL':pack(data[:,3:6],'VEC3'),'TEXCOORD_0':pack(data[:,8:],'VEC2')}
        if k=='20_bars' and data[:,6].max()>0:attrs['_CAST']=pack(data[:,6:8],'VEC2')
        if k.startswith(('10','20','30')) and occlude and role not in cfg['emission']:
            occ=np.array([ao(v) for v in data],dtype=np.uint8)
            rgba=np.full((len(occ),4),255,dtype=np.uint8)
            rgba[:,:2]=occ
            attrs['COLOR_0']=pack(rgba,'VEC4',5121,True)
        narrow=len(data)<65535
        primitives.append({'attributes':attrs,'material':material(role),'indices':pack(indices.astype(np.uint16 if narrow else np.uint32),'SCALAR',5123 if narrow else 5125)})
    print('[web]',k,len(primitives),'draws',round(time.time()-t,1),'s',flush=True)
while len(buf)%4:buf.append(0)
gltf['buffers'][0]['byteLength']=len(buf)
header=json.dumps(gltf,separators=(',',':')).encode('utf8')
header+=b' '*((-len(header))%4)
out.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(buf),len(header),b'JSON')+header+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
stats={'blender':bpy.app.version_string,'sections':summary,'webBytes':out.stat().st_size,'draws':sum(len(x['primitives']) for x in gltf['meshes']),'materials':list(roles),'aoRays':occlude}
(base/'out/manifest.json').write_text(json.dumps(stats,indent=2))
print('[web]',stats)
