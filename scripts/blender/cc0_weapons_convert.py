# scripts/blender/cc0_weapons_convert.py — Dev 2, F0036 "meanwhile prep" (local-only staging).
#
# Batch-converts Quaternius CC0 medieval_weapons FBXs -> normalized .glb staging under
# assets/cc0/weapons_glb/  (gitignored — reproducible by script, never committed).
#
# Inputs  : assets/cc0/quaternius/medieval_weapons/FBX/*.fbx   (24 files, flat materials, no textures)
# Outputs : assets/cc0/weapons_glb/wpcc0_<slug>[_<tier>].glb  one object per file, named wpcc0_<slug>
#
# Convention (final grip/socket fit happens at F0036/T0182 via units.js EQ_NODES):
#   * joined single mesh, transforms applied
#   * uniform scale normalized per class (1H sword ~1.0 m, greatsword/claymore/scythe ~1.6 m,
#     dagger ~0.35 m, spear ~2.1 m, axe/hammer ~0.9 m, bow ~1.2 m, shield diameter ~0.7 m)
#   * length axis aligned to +Y, origin at bbox centre (grip socket offset added later)
#   * tiers recolor by material name: Steel/Gold/... -> tier metal; LightWood/DarkWood -> tier wood
#   * decimate if > 2,000 tris; exports Y-up GLB
#
# Run (headless Blender 5.3.1):
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --factory-startup --background ^
#     --python scripts/blender/cc0_weapons_convert.py -- --all --tier base
#   same with --tier bronze|iron|steel (tier variants); --in Sword.fbx for a single file.

import bpy, os, sys, math

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SRC_DIR = os.path.join(ROOT, 'assets', 'cc0', 'quaternius', 'medieval_weapons', 'FBX')
OUT_DIR = os.path.join(ROOT, 'assets', 'cc0', 'weapons_glb')

# per-class uniform-scale targets (metres, longest axis)
CLASS_LEN = {
    'sword': 1.0, 'dagger': 0.35, 'axe': 0.9, 'hammer': 0.9, 'spear': 2.1,
    'scythe': 1.6, 'bow': 1.2, 'shield': 0.7, 'claymore': 1.6,
}
DEFAULT_LEN = 1.0

# tier palettes (linear RGB). wood = handle/belt parts; metal = blades/heads/rims/bosses
TIERS = {
    'base':   None,   # keep original pack palette
    'bronze': {'metal': (0.70, 0.47, 0.26), 'wood': (0.30, 0.18, 0.10), 'met': 0.85, 'rough': 0.55},
    'iron':   {'metal': (0.38, 0.40, 0.43), 'wood': (0.17, 0.12, 0.09), 'met': 0.90, 'rough': 0.70},
    'steel':  {'metal': (0.74, 0.78, 0.82), 'wood': (0.26, 0.22, 0.20), 'met': 0.95, 'rough': 0.38},
}

# material-name -> part class mapping (from inspect pass)
MAT_PART = {
    'steel': 'metal', 'lightsteel': 'metal', 'darksteel': 'metal', 'gold': 'metal', 'lightgold': 'metal',
    'red': 'metal', 'black': 'metal', 'white': 'metal',
    'lightwood': 'wood', 'darkwood': 'wood',
}

def class_for_name(name):
    low = name.lower()
    for key in ('claymore', 'scythe', 'spear', 'hammer', 'axe', 'sword', 'dagger', 'bow', 'shield'):
        if key in low:
            return key
    return None

def slug_for(name):
    return name.lower().replace(' ', '_')

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def import_fbx(path):
    bpy.ops.import_scene.fbx(filepath=path)

def keep_meshes():
    for ob in list(bpy.context.scene.objects):
        if ob.type != 'MESH':
            bpy.data.objects.remove(ob, do_unlink=True)

def join_to_one():
    meshes = [ob for ob in bpy.context.scene.objects if ob.type == 'MESH']
    if not meshes:
        return None
    bpy.ops.object.select_all(action='DESELECT')
    for ob in meshes:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    return bpy.context.active_object

def apply_transforms(ob):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

def align_length_plus_y(ob):
    """Rotate so the mesh's longest local axis points along +Y."""
    me = ob.data
    if not me.vertices:
        return
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    spans = {'x': max(xs) - min(xs), 'y': max(ys) - min(ys), 'z': max(zs) - min(zs)}
    axis = max(spans, key=spans.get)
    if axis == 'y':
        return
    if axis == 'x':
        ob.rotation_euler = (math.radians(-90), 0.0, 0.0)
    elif axis == 'z':
        ob.rotation_euler = (math.radians(90), 0.0, 0.0)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)

def normalize_scale(ob, cls):
    target = CLASS_LEN.get(cls, DEFAULT_LEN)
    me = ob.data
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    span = max(max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs))
    if span <= 0:
        return
    s = target / span
    ob.scale = (s, s, s)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

def center_origin_bottom_y(ob):
    """Origin = bbox centre on X/Z, mid-length on Y (grip socket offset added later at F0036)."""
    me = ob.data
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    cx = (max(xs) + min(xs)) / 2.0
    cy = (max(ys) + min(ys)) / 2.0
    cz = (max(zs) + min(zs)) / 2.0
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.context.scene.cursor.location = (cx, cy, cz)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR', center='MEDIAN')

def decimate_if_needed(ob, max_tris=2000):
    me = ob.data
    tris = sum(len(p.vertices) - 2 for p in me.polygons if len(p.vertices) >= 3)
    if tris <= max_tris:
        return tris
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    mod = ob.modifiers.new(name='Decimate', type='DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = max_tris / max(tris, 1)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    new_tris = sum(len(p.vertices) - 2 for p in me.polygons if len(p.vertices) >= 3)
    return new_tris

def apply_tier_materials(ob, tier):
    palette = TIERS[tier]
    if palette is None:
        return
    for slot in ob.data.materials:
        if slot is None:
            continue
        key = slot.name.lower()
        part = MAT_PART.get(key, 'metal')
        col = palette['wood' if part == 'wood' else 'metal']
        slot.diffuse_color = (*col, 1.0)
        try:
            slot.use_nodes = True
            bsdf = slot.node_tree.nodes.get('Principled BSDF')
            if bsdf:
                bsdf.inputs['Base Color'].default_value = (*col, 1.0)
                bsdf.inputs['Metallic'].default_value = palette['met']
                bsdf.inputs['Roughness'].default_value = palette['rough']
                bsdf.inputs['Specular'].default_value = 0.5
        except Exception:
            pass

def export_glb(ob, out_path):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_apply=True,
        export_yup=True,
    )

def process(fbx_path, out_dir, tier, report):
    name = os.path.splitext(os.path.basename(fbx_path))[0]
    cls = class_for_name(name)
    slug = slug_for(name)
    out_name = 'wpcc0_' + slug + (('_' + tier) if tier != 'base' else '') + '.glb'
    out_path = os.path.join(out_dir, out_name)

    clear_scene()
    import_fbx(fbx_path)
    keep_meshes()
    ob = join_to_one()
    if ob is None:
        report.append('SKIP %s: no mesh' % name)
        return
    # ensure at least one polygon remains (some FBXs have zero vertex data)
    if not ob.data.polygons:
        report.append('SKIP %s: empty mesh after import' % name)
        return
    ob.name = 'wpcc0_' + slug
    apply_transforms(ob)
    align_length_plus_y(ob)
    normalize_scale(ob, cls)
    tris_before = sum(len(p.vertices) - 2 for p in ob.data.polygons if len(p.vertices) >= 3)
    decimate_if_needed(ob)
    tris_after = sum(len(p.vertices) - 2 for p in ob.data.polygons if len(p.vertices) >= 3)
    center_origin_bottom_y(ob)
    apply_tier_materials(ob, tier)
    export_glb(ob, out_path)
    report.append('OK %s -> %s cls=%s tris=%d->%d tier=%s' % (name, out_name, cls, tris_before, tris_after, tier))

def main(argv=None):
    import argparse
    # Blender headless puts its OWN flags in sys.argv — only parse what follows "--".
    if argv is None:
        raw = sys.argv
        argv = raw[raw.index('--') + 1:] if '--' in raw else []
    parser = argparse.ArgumentParser(description='CC0 medieval_weapons FBX -> normalized glb staging')
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--in', dest='in_file', default=None)
    parser.add_argument('--out', default=OUT_DIR)
    parser.add_argument('--tier', choices=list(TIERS.keys()), default='base')
    args = parser.parse_args(argv)

    # Blender headless does not always forward argv after "--", so allow env override:
    env_tier = os.environ.get('CC0_TIER')
    if env_tier in TIERS:
        args.tier = env_tier
    env_in = os.environ.get('CC0_IN')
    if env_in and not args.in_file:
        args.in_file = env_in

    os.makedirs(args.out, exist_ok=True)
    report = []
    if args.all or args.in_file is None:
        fbs = sorted(f for f in os.listdir(SRC_DIR) if f.lower().endswith('.fbx'))
        for f in fbs:
            process(os.path.join(SRC_DIR, f), args.out, args.tier, report)
    else:
        process(os.path.join(SRC_DIR, args.in_file), args.out, args.tier, report)

    print('\n'.join(report))
    print('TIER=%s OUT=%s  files=%d' % (args.tier, args.out, len([l for l in report if l.startswith('OK')])))

if __name__ == '__main__':
    main()
