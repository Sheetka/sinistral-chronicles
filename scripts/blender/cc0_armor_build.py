# scripts/blender/cc0_armor_build.py — Dev 2, F0036 Bronze/Iron/Steel armor build (local-only staging).
# Decimates 4 iron_src_*.glb into 3 LOD presets (lean/balanced/high) with tier palettes,
# exports .glb via convert-3d-model.js afterward. Output naming wpcc0_<piece>_<preset>_<tier>.glb.
# Output dir: assets/cc0/armor_glb/ (gitignored staging). Previews: assets/previews/.
#
# Run (headless Blender 5.3.1):
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --factory-startup --background \
#     --python scripts/blender/cc0_armor_build.py

import bpy, os, sys, math

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SRC_DIR = os.path.join(ROOT, 'assets', 'cc0', 'sketchfab_armor')
OUT_DIR = os.path.join(ROOT, 'assets', 'cc0', 'armor_glb')
PREVIEW_DIR = os.path.join(ROOT, 'assets', 'previews')

TIER_PALETTE = {
    'bronze':  {'r': 0.70, 'g': 0.47, 'b': 0.26, 'rough': 0.55, 'metallic': 0.85},
    'iron':    {'r': 0.38, 'g': 0.40, 'b': 0.43, 'rough': 0.70, 'metallic': 0.90},
    'steel':   {'r': 0.74, 'g': 0.78, 'b': 0.82, 'rough': 0.38, 'metallic': 0.95},
}
PIECES = ['helm', 'chest', 'gauntlets', 'greaves']
PRESETS = ['lean', 'balanced', 'high']
TRI_TARGET = {'lean': 1500, 'balanced': 3500, 'high': 7000}

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def import_glb(path):
    bpy.ops.import_scene.gltf(filepath=path)

def count_tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons if len(p.vertices) >= 3)

def decimate_ratio(ob, target_tris):
    tris = count_tris(ob)
    if tris <= target_tris:
        return 1.0
    return target_tris / max(tris, 1)

def apply_decimate(ob, ratio):
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    mod = ob.modifiers.new(name='Decimate', type='DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)

def set_material_palette(ob, tier_info):
    for slot in ob.data.materials:
        if slot is None:
            continue
        try:
            slot.use_nodes = True
            bsdf = slot.node_tree.nodes.get('Principled BSDF')
            if bsdf:
                bsdf.inputs['Base Color'].default_value = (
                    tier_info['r'], tier_info['g'], tier_info['b'], 1.0
                )
                bsdf.inputs['Metallic'].default_value = tier_info['metallic']
                bsdf.inputs['Roughness'].default_value = tier_info['rough']
                bsdf.inputs['Specular'].default_value = 0.5
        except Exception:
            pass

def center_origin(ob):
    me = ob.data
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    cx = (max(xs) + min(xs)) / 2.0; cy = (max(ys) + min(ys)) / 2.0; cz = (max(zs) + min(zs)) / 2.0
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.scene.cursor.location = (cx, cy, cz)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR', center='MEDIAN')

def export_glb(ob, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', export_apply=True, export_yup=True,
    )

def main(argv=None):
    import argparse
    if argv is None:
        raw = sys.argv
        argv = raw[raw.index('--') + 1:] if '--' in raw else []
    parser = argparse.ArgumentParser()
    parser.add_argument('--pieces', nargs='+', default=PIECES, choices=PIECES + ['all'])
    parser.add_argument('--tiers', nargs='+', default=['bronze','iron','steel'], choices=['bronze','iron','steel'])
    args = parser.parse_args(argv)
    pieces = PIECES if 'all' in args.pieces else args.pieces
    tiers = args.tiers
    os.makedirs(OUT_DIR, exist_ok=True)
    for piece in pieces:
        src_glb = os.path.join(SRC_DIR, f'iron_src_{piece}.glb')
        if not os.path.exists(src_glb):
            print(f'SKIP {piece}: source not found')
            continue
        base = f'wpcc0_{piece}'
        for tier in tiers:
            pal = TIER_PALETTE[tier]
            for preset in PRESETS:
                clear_scene()
                import_glb(src_glb)
                objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
                if not objs:
                    print(f'SKIP {piece} {preset} {tier}: no mesh')
                    continue
                ob = objs[0]
                ratio = decimate_ratio(ob, TRI_TARGET[preset])
                if ratio < 1.0:
                    apply_decimate(ob, ratio)
                set_material_palette(ob, pal)
                center_origin(ob)
                out_path = os.path.join(OUT_DIR, f'{base}_{preset}_{tier}.glb')
                export_glb(ob, out_path)
                print(f'OK {piece} {preset} {tier} -> {out_path} tris~{TRI_TARGET[preset]}')
    print('Done:', OUT_DIR)

if __name__ == '__main__':
    main()