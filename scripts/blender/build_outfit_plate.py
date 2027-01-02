# scripts/blender/build_outfit_plate.py - T0182: Plate (Heavy Armour) base outfit
import functools, os
import bpy
print = functools.partial(print, flush=True)
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.dirname(os.path.dirname(HERE))
MODELS=os.path.join(ROOT,'assets','models')
PIECES=['helm','chest','gauntlets','greaves']
PRESET='high'

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def import_glb(path):
    before={o.name for o in bpy.context.scene.objects}
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.context.scene.objects if o.name not in before]

def build_outfit():
    clear_scene(); arms=[]; meshes=[]
    for p in PIECES:
        src=os.path.join(MODELS,'armor_plate_%s_%s.glb'%(p,PRESET))
        new=import_glb(src)
        na=[o for o in new if o.type=='ARMATURE']
        nm=[o for o in new if o.type=='MESH']
        for o in nm:
            o.name='outfit_plate_'+p
        meshes+=nm
        arms+=na
    if not arms:
        raise RuntimeError('no armatures found')
    arm=arms[0]
    for o in meshes:
        for m in o.modifiers:
            if m.type=='ARMATURE':
                m.object=arm
        try:
            o.parent=arm
        except Exception:
            pass
    for a in arms[1:]:
        bpy.data.objects.remove(a, do_unlink=True)
    mats=[m for m in bpy.data.materials if m.users]
    if not mats:
        raise RuntimeError('no materials')
    mat=mats[0]
    for m in mats[1:]:
        bpy.data.materials.remove(m)
    for o in meshes:
        for i in range(len(o.material_slots)):
            o.material_slots[i].material=mat
    mat.name='armor'

    # Normalize rest-pose scale and axes to match body_a/body_b (fixes 100× explosion on mount)
    if arm:
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.transform_apply(scale=True, rotation=True)
    for o in bpy.context.scene.objects:
        if o.type == "MESH":
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(scale=True, rotation=True)

    out=os.path.join(MODELS,'outfit_plate.glb')
    bpy.ops.export_scene.gltf(
        filepath=out, export_format='GLB', export_apply=True,
        export_animations=False, export_skins=True, export_yup=True,
        export_texcoords=True, export_normals=True, export_tangents=True,
        export_materials='EXPORT', export_image_format='JPEG',
        export_jpeg_quality=85)
    tris=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
    print('OK', out, 'tris=%d'%tris, 'bones=%d'%len(arm.data.bones))

build_outfit()
