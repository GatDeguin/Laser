"""Open a clean Blender scene, import the delivered GLB and validate its meshes against the export manifest."""
import bpy, json, math
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parents[1]
manifest=json.loads((base/'out/manifest.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base.parent/'public/art/orun.glb'))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
total=sum(len(m.data.polygons) for m in meshes)
expected=sum(o['triangles'] for o in manifest['sections'].values())
assert expected==total,(expected,total)
assert all(math.isfinite(co) for ob in meshes for v in ob.data.vertices for co in v.co)
print('[check] reimported triangles',total,'material slots',len(bpy.data.materials))
# glTF importer splits materials shared by primitives with and without COLOR_0.
roles={m.name.split('.')[0] for m in bpy.data.materials}
print('[check] material assignments',[m.name for m in bpy.data.materials])
assert not set(manifest['materials'])-roles
for tag in ['10_hall','20_bars','30_city','Skiff01','Skiff02','Skiff03','Skiff04','NimBody','NimHead','NimFinL','NimFinR','Train']:
    obj=bpy.data.objects.get(tag)
    assert obj,tag
    print('[part]',tag,tuple(round(v,2) for v in obj.dimensions))
