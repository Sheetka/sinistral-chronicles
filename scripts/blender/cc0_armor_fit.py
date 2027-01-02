# scripts/blender/cc0_armor_fit.py — Dev 2, F0036 Phase 2:
# 12 armor GLBs (4 pieces x 3 LOD presets) fitted to Quaternius Male.glb,
# dark-gothic texture pass (desaturate + darken), JPEG export, 512x512 previews.
# Usage (headless Blender 5.3.1):
#   blender --factory-startup --background --python scripts/blender/cc0_armor_fit.py
#   blender --factory-startup --background --python scripts/blender/cc0_armor_fit.py -- --preview

import bpy, os, sys, math
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SRC_DIR = os.path.join(ROOT, 'assets', 'cc0', 'sketchfab_armor')
OUT_DIR = os.path.join(ROOT, 'assets', 'models')
PREVIEW_DIR = os.path.join(ROOT, 'assets', 'previews')
MALE_GLB = os.path.join(ROOT, 'assets', 'cc0', 'quaternius', 'base_characters', 'Exports', 'Godot - UE', 'Male.glb')

PIECES = ['helm', 'chest', 'gauntlets', 'greaves']
PRESETS = ['lean', 'balanced', 'high']
TRI_TARGET = {'lean': 1200, 'balanced': 3500, 'high': 7000}
TEX_TARGET = {'lean': 512, 'balanced': 1024, 'high': 1024}

# Bone ranges each piece wraps on the Quaternius Male rig (65 joints).
TARGET_BONES = {
    'helm': ['Head'],
    'chest': ['spine_01', 'spine_02', 'spine_03'],
    'gauntlets': ['hand_l', 'hand_r', 'lowerarm_l', 'lowerarm_r'],
    'greaves': ['thigh_l', 'thigh_r', 'calf_l', 'calf_r'],
}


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


def world_bbox(ob):
    me = ob.data
    mw = ob.matrix_world
    pts = [mw @ v.co for v in me.vertices]
    xs = [p.x for p in pts]; ys = [p.y for p in pts]; zs = [p.z for p in pts]
    return (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))


def align_piece_to_male(armor_ob, piece_name, male_arm):
    """Scale + translate armor_ob to wrap the corresponding body region of male_arm."""
    body_mesh = None
    for o in bpy.context.scene.objects:
        if o.type == 'MESH' and o.name.startswith('M_Human_Body'):
            body_mesh = o
            break
    if not body_mesh or not male_arm:
        print(f'  WARNING: missing body/armature for alignment')
        return
    bones = TARGET_BONES.get(piece_name, [])
    # Measure the actual body region: body-mesh vertices whose weight on any
    # target-bone vertex group is significant (rest pose, Blender Z-up).
    vgroups = {}
    for bn in bones:
        vg = body_mesh.vertex_groups.get(bn)
        if vg:
            vgroups[vg.index] = bn
    pts = []
    if vgroups:
        mw = body_mesh.matrix_world
        for v in body_mesh.data.vertices:
            for g in v.groups:
                if g.group in vgroups and g.weight > 0.25:
                    pts.append(mw @ v.co)
                    break
    if not pts:
        # Fallback: bone head/tail endpoints
        if male_arm and male_arm.data.bones:
            for bn in bones:
                b = male_arm.data.bones.get(bn)
                if b:
                    pts.append(male_arm.matrix_world @ b.head)
                    pts.append(male_arm.matrix_world @ b.tail)
    if not pts:
        print(f'  WARNING: no alignment reference points for {piece_name}')
        return
    xs = [p.x for p in pts]; ys = [p.y for p in pts]; zs = [p.z for p in pts]
    tx0, tx1 = min(xs), max(xs)
    ty0, ty1 = min(ys), max(ys)
    tz0, tz1 = min(zs), max(zs)
    print(f'  target region for {piece_name}: X[{tx0:.3f},{tx1:.3f}] Y[{ty0:.3f},{ty1:.3f}] Z[{tz0:.3f},{tz1:.3f}] ({len(pts)} verts)')
    ax0, ax1, ay0, ay1, az0, az1 = world_bbox(armor_ob)
    sx = (tx1 - tx0) / max(ax1 - ax0, 1e-4)
    sy = (ty1 - ty0) / max(ay1 - ay0, 1e-4)
    sz = (tz1 - tz0) / max(az1 - az0, 1e-4)
    s = min(sx, sy, sz) * 0.95
    armor_ob.scale = (armor_ob.scale.x * s, armor_ob.scale.y * s, armor_ob.scale.z * s)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ax0, ax1, ay0, ay1, az0, az1 = world_bbox(armor_ob)
    dx = (tx0 + tx1) / 2 - (ax0 + ax1) / 2
    dy = (ty0 + ty1) / 2 - (ay0 + ay1) / 2
    dz = (tz0 + tz1) / 2 - (az0 + az1) / 2
    armor_ob.location += Vector((dx, dy, dz))
    print(f'  aligned {piece_name}: scale={s:.3f} translate=({dx:.3f},{dy:.3f},{dz:.3f}) targetY=[{ty0:.2f},{ty1:.2f}]')


def dark_gothic_pass(target_px):
    """Desaturate + darken all images, then downscale to target_px (lanczos-ish)."""
    for img in list(bpy.data.images):
        if img.source in ('VIEWER', 'GENERATED') or img.size[0] == 0:
            continue
        w, h = img.size
        long_edge = max(w, h)
        if long_edge > target_px:
            f = target_px / float(long_edge)
            img.scale(max(1, int(round(w * f))), max(1, int(round(h * f))))
        w2, h2 = img.size
        px = list(img.pixels)
        for i in range(0, len(px), 4):
            r, g, b, a = px[i], px[i+1], px[i+2], px[i+3]
            luma = 0.2126*r + 0.7152*g + 0.0722*b
            s = 0.72
            r = luma + (r - luma) * s
            g = luma + (g - luma) * s
            b = luma + (b - luma) * s
            r = max(0.0, min(1.0, r - 0.06))
            g = max(0.0, min(1.0, g - 0.06))
            b = max(0.0, min(1.0, b - 0.06))
            px[i], px[i+1], px[i+2] = r, g, b
        img.pixels = px
        print(f'  tex {img.name}: {w}x{h} -> {w2}x{h2} (dark-gothic pass applied)')


def rename_materials_to_tint_slots(ob):
    """Rename mesh material slots to game tint keys: 'armor' for metal, 'grip' for leather/straps."""
    for idx, slot in enumerate(ob.data.materials):
        if slot is None:
            continue
        if len(ob.data.materials) == 1:
            slot.name = 'armor'
        else:
            slot.name = 'armor' if idx == 0 else 'grip'
        print(f'  mat slot {idx} -> {slot.name}')


def strip_extra_uv_layers(ob):
    me = ob.data
    while len(me.uv_layers) > 1:
        me.uv_layers.remove(me.uv_layers[-1])


def center_origin(ob):
    me = ob.data
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    cx = (max(xs) + min(xs)) / 2.0; cy = (max(ys) + min(ys)) / 2.0; cz = (max(zs) + min(zs)) / 2.0
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.scene.cursor.location = (cx, cy, cz)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR', center='MEDIAN')


def fit_piece_to_rig(ob, piece_name, male_arm):
    """Weight transfer: helm rigid Head; chest/gauntlets/greaves Data Transfer from Male body mesh."""
    if not male_arm:
        print(f'  WARNING: no armature for {piece_name}')
        return
    mod = ob.modifiers.get('Armature')
    if not mod:
        mod = ob.modifiers.new(name='Armature', type='ARMATURE')
    mod.object = male_arm
    try:
        ob.parent = male_arm
    except Exception:
        pass

    try:
        if piece_name == 'helm':
            vg = ob.vertex_groups.get('Head') or ob.vertex_groups.new(name='Head')
            for v in ob.data.vertices:
                vg.add([v.index], 1.0, 'REPLACE')
            print(f'  helm rigid-bound to Head bone')
        else:
            src_mesh = None
            for o in bpy.context.scene.objects:
                if o.type == 'MESH' and o.name.startswith('M_Human_Body'):
                    src_mesh = o
                    break
            if not src_mesh:
                print(f'  {piece_name}: no M_Human_Body for Data Transfer')
                return
            dt = ob.modifiers.new(name='DataTransfer', type='DATA_TRANSFER')
            dt.object = src_mesh
            dt.use_vert_data = True
            dt.data_types_verts = {'VGROUP_WEIGHTS'}
            dt.vert_mapping = 'POLY_NEAREST'
            dt.mix_mode = 'REPLACE'
            bpy.context.view_layer.objects.active = ob
            bpy.ops.object.datalayout_transfer(modifier=dt.name)
            bpy.ops.object.modifier_apply(modifier=dt.name)
            print(f'  {piece_name}: weight transfer from Male body applied')
    except Exception as e:
        print(f'  {piece_name}: fit warning ({e})')


def export_glb(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_apply=True,
        export_yup=True,
        export_image_format='JPEG',
        export_jpeg_quality=85,
    )


def render_preview_grid(preset):
    """Arrange the 4 pieces in a row and render 512x512."""
    scn = bpy.context.scene
    scn.render.resolution_x = 512
    scn.render.resolution_y = 512
    scn.render.film_transparent = True
    scn.render.image_settings.file_format = 'PNG'
    cam = bpy.data.objects.get('Camera')
    if not cam:
        cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
        bpy.context.collection.objects.link(cam)
    cam.location = (0, -5.5, 2.2)
    cam.rotation_euler = (math.radians(60), 0, 0)
    scn.camera = cam
    light = bpy.data.objects.get('Sun')
    if not light:
        light = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
        bpy.context.collection.objects.link(light)
    light.data.energy = 3.0
    light.rotation_euler = (math.radians(-45), 0, 0)
    for i, piece in enumerate(PIECES):
        ob = bpy.context.scene.objects.get(f'armor_plate_{piece}_{preset}')
        if ob:
            ob.location = (i * 1.2 - 1.8, 0, 0)
    out_path = os.path.join(PREVIEW_DIR, f'f0036_armor_{preset}.png')
    os.makedirs(PREVIEW_DIR, exist_ok=True)
    scn.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f'  Preview rendered: {out_path}')


def main(argv=None):
    import argparse
    if argv is None:
        raw = sys.argv
        argv = raw[raw.index('--') + 1:] if '--' in raw else []
    parser = argparse.ArgumentParser()
    parser.add_argument('--pieces', nargs='+', default=PIECES, choices=PIECES + ['all'])
    parser.add_argument('--presets', nargs='+', default=PRESETS, choices=PRESETS + ['all'])
    parser.add_argument('--preview', action='store_true', help='render 512x512 previews after export')
    args = parser.parse_args(argv)
    pieces = PIECES if 'all' in args.pieces else args.pieces
    presets = PRESETS if 'all' in args.presets else args.presets

    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(PREVIEW_DIR, exist_ok=True)

    # Preview-only mode: load already-exported GLBs and render grids
    if args.preview:
        for preset in presets:
            clear_scene()
            for piece in pieces:
                glb_path = os.path.join(OUT_DIR, f'armor_plate_{piece}_{preset}.glb')
                if os.path.exists(glb_path):
                    bpy.ops.import_scene.gltf(filepath=glb_path)
                    for o in bpy.context.scene.objects:
                        if o.type == 'MESH' and o.name.startswith('Object'):
                            o.name = f'armor_plate_{piece}_{preset}'
            render_preview_grid(preset)
        print('Previews done.')
        return

    for piece in pieces:
        src_glb = os.path.join(SRC_DIR, f'iron_src_{piece}.glb')
        if not os.path.exists(src_glb):
            print(f'SKIP {piece}: source not found')
            continue

        for preset in presets:
            target_px = TEX_TARGET[preset]
            out_path = os.path.join(OUT_DIR, f'armor_plate_{piece}_{preset}.glb')
            print(f'Processing {piece} {preset} -> target texel {target_px}px, tris target {TRI_TARGET[preset]}')

            clear_scene()
            import_glb(MALE_GLB)
            male_arm = None
            for o in bpy.context.scene.objects:
                if o.type == 'ARMATURE':
                    male_arm = o
                    break

            before = set(o.name for o in bpy.context.scene.objects)
            import_glb(src_glb)

            new_objs = [o for o in bpy.context.scene.objects if o.name not in before and o.type == 'MESH']
            if not new_objs:
                print(f'SKIP {piece} {preset}: no mesh')
                continue
            ob = new_objs[0]
            if len(new_objs) > 1:
                bpy.ops.object.select_all(action='DESELECT')
                for o in new_objs:
                    o.select_set(True)
                bpy.context.view_layer.objects.active = ob
                bpy.ops.object.join()

            ratio = decimate_ratio(ob, TRI_TARGET[preset])
            if ratio < 1.0:
                apply_decimate(ob, ratio)
                print(f'  decimated ratio {ratio:.4f} -> {count_tris(ob)} tris')

            dark_gothic_pass(target_px)
            rename_materials_to_tint_slots(ob)
            strip_extra_uv_layers(ob)
            align_piece_to_male(ob, piece, male_arm)
            fit_piece_to_rig(ob, piece, male_arm)
            center_origin(ob)

            for o in list(bpy.context.scene.objects):
                if o != ob and o.type != 'ARMATURE':
                    bpy.data.objects.remove(o, do_unlink=True)

            export_glb(out_path)
            print(f'OK {piece} {preset} -> {out_path}')

    # Previews
    for preset in presets:
        clear_scene()
        for piece in pieces:
            glb_path = os.path.join(OUT_DIR, f'armor_plate_{piece}_{preset}.glb')
            if os.path.exists(glb_path):
                bpy.ops.import_scene.gltf(filepath=glb_path)
                for o in bpy.context.scene.objects:
                    if o.type == 'MESH' and o.name.startswith('Object'):
                        o.name = f'armor_plate_{piece}_{preset}'
        render_preview_grid(preset)

    print('Fitted armor pipeline done:', OUT_DIR)


if __name__ == '__main__':
    main()
