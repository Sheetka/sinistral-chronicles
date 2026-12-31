# scripts/blender/render_item_icons.py
# Dev 2 lane (F0036 local-only staging).
# Renders every .glb in --src to 256x256 transparent RGBA PNG in --out/<prefix>.
# Usage: blender --factory-startup --background --python scripts/blender/render_item_icons.py -- --src <src> [--out <out>] [--tier base|bronze|iron|steel]

import argparse
import os
import sys
import math
import glob
import numpy as np
from mathutils import Vector
import bpy

def _lin_to_srgb(c):
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1.0 / 2.4) - 0.055)


def _srgb_to_lin(c):
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.04045, c / 12.92, np.power((c + 0.055) / 1.055, 2.4))


def post_filter_png(path, seed_offset=0):
    """Apply 2D-icon post-filter: dark ink outline (outside alpha only), contrast, posterize, warm/cool grade, grain."""
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels, dtype=np.float32).reshape(h, w, 4)
    # img.pixels are LINEAR floats; do the tone ops in sRGB space so posterize
    # doesn't crush mid-tones to black.
    rgb = _lin_to_srgb(px[..., :3].copy())
    alpha = px[..., 3]
    orig_mask = alpha > 0.5

    # 1) Dark ink outline: dilate alpha mask by ~2px (two 1px Chebyshev dilations)
    #    and paint ONLY the added outer ring (never the interior silhouette).
    mask = orig_mask.copy()
    for _ in range(2):
        dilated = np.zeros_like(mask)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                shifted = np.roll(mask, shift=(dy, dx), axis=(0, 1))
                if dy > 0:
                    shifted[:dy, :] = False
                elif dy < 0:
                    shifted[dy:, :] = False
                if dx > 0:
                    shifted[:, :dx] = False
                elif dx < 0:
                    shifted[:, dx:] = False
                dilated |= shifted
        mask = dilated
    outline = mask & ~orig_mask

    # 2) Contrast boost anchored on the mask's median luminance (keeps hue + overall
    #    brightness; a per-channel stretch + 0.5 anchor crushed dark steel chests).
    if orig_mask.any():
        lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
        mid = float(np.median(lum[orig_mask]))
        factor = 1.18
        rgb_c = np.clip(mid + (rgb - mid) * factor, 0.0, 1.0)
    else:
        rgb_c = rgb

    # 3) Posterize LUMINANCE only (round, not floor) so the steel hue stays clean —
    #    per-channel quantisation gave red/green blotches on metal.
    K = 5
    Lc = 0.2126 * rgb_c[..., 0] + 0.7152 * rgb_c[..., 1] + 0.0722 * rgb_c[..., 2]
    Lq = np.floor(Lc * K + 0.5) / K
    scale = np.where(Lc > 1e-4, Lq / np.maximum(Lc, 1e-4), 1.0)
    rgb_p = np.clip(rgb_c * scale[..., None], 0.0, 1.0)

    # 4) Warm key / cool shadow grade
    L = 0.2126 * rgb_p[..., 0] + 0.7152 * rgb_p[..., 1] + 0.0722 * rgb_p[..., 2]
    grade = (L - 0.5) * 0.08
    rgb_p[..., 0] = np.clip(rgb_p[..., 0] + grade, 0.0, 1.0)
    rgb_p[..., 2] = np.clip(rgb_p[..., 2] - grade, 0.0, 1.0)

    # 5) Subtle grain (seeded per image)
    rng = np.random.default_rng(seed_offset)
    grain = rng.normal(0.0, 0.012, size=rgb.shape)
    rgb_p = np.clip(rgb_p + grain, 0.0, 1.0)

    # Compose: interior keeps the filtered colour + original alpha; outline ring gets ink.
    ink = np.array([11 / 255.0, 12 / 255.0, 16 / 255.0], dtype=np.float32)
    out = np.zeros_like(px)
    out[orig_mask, :3] = rgb_p[orig_mask]
    out[orig_mask, 3] = alpha[orig_mask]
    out[outline, :3] = ink
    out[outline, 3] = 1.0

    # img.pixels expects LINEAR floats — convert the sRGB result back.
    out[..., :3] = _srgb_to_lin(out[..., :3])

    # Save back to the same file
    img.pixels = out.flatten().tolist()
    img.save()
    bpy.data.images.remove(img, do_unlink=True)


def assert_icon_pixels(path):
    """Mandatory render gate (.clinerules/02-3d-art-audio.md): fail loudly on a
    pitch-black silhouette, an empty frame, or a cropped model."""
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels, dtype=np.float32).reshape(h, w, 4)
    # Image is RGBA with a transparent background; interior + ink ring are opaque.
    mask = px[..., 3] > 0.5
    srgb = _lin_to_srgb(px[..., :3])
    lum = 0.2126 * srgb[..., 0] + 0.7152 * srgb[..., 1] + 0.0722 * srgb[..., 2]
    cover = float(mask.mean())
    mean_b = float(lum[mask].mean()) * 255.0 if mask.any() else 0.0
    ys, xs = np.where(mask)
    border = bool(xs.size) and bool(xs.min() == 0 or ys.min() == 0 or xs.max() == w - 1 or ys.max() == h - 1)
    print("  pixel check %s: mean=%.1f/255 cover=%.1f%% border=%s"
          % (os.path.basename(path), mean_b, cover * 100.0, border))
    sys.stdout.flush()
    bpy.data.images.remove(img, do_unlink=True)
    if mean_b < 25.0:
        raise RuntimeError("%s: mean brightness %.1f < 25/255 (black silhouette)" % (path, mean_b))
    if cover < 0.10 or cover > 0.90:
        raise RuntimeError("%s: coverage %.1f%% outside 10-90%% (empty / cropped model)" % (path, cover * 100.0))
    if border:
        raise RuntimeError("%s: model touches the image border (cropped)" % path)


def main():
    # Blender headless puts its OWN flags in sys.argv — only parse what follows "--".
    raw = sys.argv
    argv = raw[raw.index('--') + 1:] if '--' in raw else []

    parser = argparse.ArgumentParser()
    parser.add_argument('--src', default='assets/cc0/weapons_glb')
    parser.add_argument('--out', default='assets/icons/weapons')
    parser.add_argument('--tier', choices=['base','bronze','iron','steel'], default='base')
    parser.add_argument('--glob', default='*.glb', help='filename glob inside --src (e.g. armor_plate_*.glb)')
    parser.add_argument('--az-offset', type=float, default=None,
                        help='debug override for the per-piece azimuth offset (degrees)')
    args = parser.parse_args(argv)

    src_dir = os.path.abspath(args.src)
    out_dir = os.path.abspath(args.out)
    tier = args.tier

    os.makedirs(out_dir, exist_ok=True)
    report = []

    for fb in sorted(glob.glob(os.path.join(src_dir, args.glob))):
        name = os.path.splitext(os.path.basename(fb))[0]
        # Strip the wpcc0_ prefix if present (standard naming convention)
        if name.lower().startswith('wpcc0_'):
            name = name[6:]  # remove 'wpcc0_'
        slug = name.lower().replace(' ', '_')
        out_name = 'wpcc0_' + slug + ('_' + tier if tier != 'base' else '') + '.png'
        out_path = os.path.join(out_dir, out_name)

        # Clear scene
        bpy.ops.wm.read_factory_settings(use_empty=True)

        # Import GLB
        bpy.ops.import_scene.gltf(filepath=fb)

        # Keep only mesh objects
        kept = [o for o in list(bpy.context.scene.objects) if o.type == 'MESH']
        if not kept:
            report.append(f'SKIP {fb}: no mesh')
            continue

        # Freeze armature/modifier deformation (rest pose) into static meshes, then join.
        bpy.ops.object.select_all(action='DESELECT')
        for m in kept:
            m.select_set(True)
        bpy.context.view_layer.objects.active = kept[0]
        bpy.ops.object.convert(target='MESH')
        kept = [o for o in list(bpy.context.scene.objects) if o.type == 'MESH']
        bpy.ops.object.select_all(action='DESELECT')
        for m in kept:
            m.select_set(True)
        bpy.context.view_layer.objects.active = kept[0]
        bpy.ops.object.join()
        joined = bpy.context.active_object

        # Bake the object transform into the mesh so mesh data == world space.
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

        # Some source pieces are stored lying flat (chest spans ~45x53x23 units in
        # X/Y/Z). Stand them upright before framing so the icon reads as worn.
        from mathutils import Matrix, Vector
        ROT_X_DEG = {'chest': -90.0}
        for key, rot_x in ROT_X_DEG.items():
            if key in slug.lower():
                joined.data.transform(Matrix.Rotation(math.radians(rot_x), 4, 'X'))
                joined.data.update()

        # World-space bounding box from the actual (evaluated) vertices.
        world_verts = [v.co for v in joined.data.vertices]
        xs = [c.x for c in world_verts]
        ys = [c.y for c in world_verts]
        zs = [c.z for c in world_verts]
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        min_z, max_z = min(zs), max(zs)
        center = Vector([(min_x + max_x) / 2.0, (min_y + max_y) / 2.0, (min_z + max_z) / 2.0])
        half_extents = Vector([(max_x - min_x) / 2.0, (max_y - min_y) / 2.0, (max_z - min_z) / 2.0])
        max_extent = max(half_extents)

        # Camera: orthographic, 3/4 hero angle (azimuth 35°, elevation 15°).
        # Some pieces face the opposite way after standing them upright.
        AZIMUTH_OFFSET_DEG = {'chest': 180.0}
        az_offset = 0.0
        for key, off in AZIMUTH_OFFSET_DEG.items():
            if key in slug.lower():
                az_offset = off
        if args.az_offset is not None:
            az_offset = args.az_offset
        azimuth = math.radians(35.0 + az_offset)
        elevation = math.radians(15.0)
        dir_vec = Vector((
            math.cos(elevation) * math.sin(azimuth),
            math.cos(elevation) * math.cos(azimuth),
            math.sin(elevation)
        ))
        # For orthographic camera, ortho_scale equals the width of the view in world units.
        ortho_scale = max_extent * 2.5  # 2.5 factor gives ~80% fill (since max_extent is half-extent)
        # Scale-aware camera distance (pieces range ~2 to ~50 units across).
        cam_dist = max_extent * 4.0 + 1.0
        cam_loc = center + dir_vec * cam_dist
        # Create camera
        cam_data = bpy.data.cameras.new(name='IconCam')
        cam_data.type = 'ORTHO'
        cam_data.ortho_scale = ortho_scale
        cam_data.clip_start = max_extent * 0.01
        cam_data.clip_end = max_extent * 30.0 + 10.0
        cam_obj = bpy.data.objects.new('IconCam', cam_data)
        bpy.context.scene.collection.objects.link(cam_obj)
        bpy.context.scene.camera = cam_obj
        cam_obj.location = cam_loc
        # Point camera at center
        direction = center - cam_loc
        rot_quat = direction.to_track_quat('-Z', 'Y')
        cam_obj.rotation_euler = rot_quat.to_euler()

        # Lights: directional suns (scale-independent) so PBR metal reads at any
        # model size. Key (camera side, warm), fill (cool), rim (behind, cool).
        def add_sun(name, direction, energy, color):
            d = bpy.data.lights.new(name=name, type='SUN')
            d.energy = energy
            d.color = color
            d.angle = math.radians(8.0)
            o = bpy.data.objects.new(name, d)
            bpy.context.scene.collection.objects.link(o)
            o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
            return o

        # Rotate the light rig with the camera azimuth offset (chest faces +Y).
        ca, sa = math.cos(math.radians(az_offset)), math.sin(math.radians(az_offset))
        def rot_z(v):
            return (v[0] * ca - v[1] * sa, v[0] * sa + v[1] * ca, v[2])

        add_sun('KeySun', rot_z((-0.55, -0.70, -0.55)), 4.5, (1.0, 0.88, 0.68))
        add_sun('FillSun', rot_z((0.75, -0.45, -0.20)), 1.6, (0.72, 0.80, 1.0))
        add_sun('RimSun', rot_z((0.25, 0.80, -0.35)), 3.2, (0.82, 0.90, 1.0))

        # Render settings
        scene = bpy.context.scene
        # World environment so metallic PBR surfaces have something to reflect.
        world = bpy.data.worlds.new('IconWorld')
        world.use_nodes = True
        bg = world.node_tree.nodes.get('Background')
        if bg:
            bg.inputs[0].default_value = (0.42, 0.45, 0.52, 1.0)
            bg.inputs[1].default_value = 1.0
        scene.world = world
        scene.render.engine = 'CYCLES'
        scene.cycles.device = 'CPU'
        scene.cycles.samples = 32
        scene.render.resolution_x = 256
        scene.render.resolution_y = 256
        scene.render.image_settings.file_format = 'PNG'
        scene.render.image_settings.color_mode = 'RGBA'
        scene.render.image_settings.color_depth = '8'
        scene.render.film_transparent = True
        scene.view_settings.view_transform = 'Standard'

        # Render to final output directly
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)

        report.append(f'OK {fb} -> {out_name}')
        post_filter_png(out_path)
        assert_icon_pixels(out_path)

    print('\n'.join(report))

if __name__ == '__main__':
    main()