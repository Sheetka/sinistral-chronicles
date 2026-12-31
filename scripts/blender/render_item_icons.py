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

def post_filter_png(path, seed_offset=0):
    """Apply 2D-icon post-filter: dark ink outline, contrast, posterize, warm/cool grade, grain."""
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels, dtype=np.float32).reshape(h, w, 4)
    rgb = px[..., :3]
    alpha = px[..., 3]

    # 1) Dark ink outline: dilate alpha mask by ~2px (two 1px Chebyshev dilations)
    mask = alpha > 0.5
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
    ink = np.array([11 / 255.0, 12 / 255.0, 16 / 255.0], dtype=np.float32)
    px[mask] = [ink[0], ink[1], ink[2], 1.0]

    # 2) Contrast boost on RGB (per-channel)
    valid = alpha > 0.5
    if valid.any():
        c_min = rgb[valid].min(axis=0)
        c_max = rgb[valid].max(axis=0)
        c_range = np.where(c_max - c_min > 1e-4, c_max - c_min, 1.0)
        rgb_n = (rgb - c_min) / c_range
        factor = 1.18
        rgb_c = np.clip(0.5 + (rgb_n - 0.5) * factor, 0.0, 1.0)
        px[..., :3] = rgb_c
    else:
        rgb_c = rgb

    # 3) Posterize to K levels (per-channel)
    K = 4
    px[..., :3] = np.floor(rgb_c * K) / K

    # 4) Warm key / cool shadow grade
    L = 0.2126 * px[..., 0] + 0.7152 * px[..., 1] + 0.0722 * px[..., 2]
    grade = (L - 0.5) * 0.08
    px[..., 0] = np.clip(px[..., 0] + grade, 0.0, 1.0)
    px[..., 2] = np.clip(px[..., 2] - grade, 0.0, 1.0)

    # 5) Subtle grain (seeded per image)
    rng = np.random.default_rng(seed_offset)
    grain = rng.normal(0.0, 0.02, size=rgb.shape)
    px[..., :3] = np.clip(px[..., :3] + grain, 0.0, 1.0)

    # Save back to the same file
    img.pixels = px.flatten().tolist()
    img.save()
    bpy.data.images.remove(img, do_unlink=True)


def main():
    # Blender headless puts its OWN flags in sys.argv — only parse what follows "--".
    raw = sys.argv
    argv = raw[raw.index('--') + 1:] if '--' in raw else []

    parser = argparse.ArgumentParser()
    parser.add_argument('--src', default='assets/cc0/weapons_glb')
    parser.add_argument('--out', default='assets/icons/weapons')
    parser.add_argument('--tier', choices=['base','bronze','iron','steel'], default='base')
    args = parser.parse_args(argv)

    src_dir = os.path.abspath(args.src)
    out_dir = os.path.abspath(args.out)
    tier = args.tier

    os.makedirs(out_dir, exist_ok=True)
    report = []

    for fb in sorted(glob.glob(os.path.join(src_dir, '*.glb'))):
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

        # Join all meshes into one
        bpy.ops.object.select_all(action='DESELECT')
        for m in kept:
            m.select_set(True)
        bpy.context.view_layer.objects.active = kept[0]
        bpy.ops.object.join()
        joined = bpy.context.active_object

        # Compute world-space bounding box from local bound_box corners
        # bound_box returns 8 corners in local coordinates
        from mathutils import Vector
        local_corners = joined.bound_box
        world_corners = [joined.matrix_world @ Vector(c) for c in local_corners]
        xs = [c[0] for c in world_corners]
        ys = [c[1] for c in world_corners]
        zs = [c[2] for c in world_corners]
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        min_z, max_z = min(zs), max(zs)
        center = Vector([(min_x + max_x) / 2.0, (min_y + max_y) / 2.0, (min_z + max_z) / 2.0])
        half_extents = Vector([(max_x - min_x) / 2.0, (max_y - min_y) / 2.0, (max_z - min_z) / 2.0])
        max_extent = max(half_extents)

        # Camera: orthographic, 3/4 hero angle (azimuth 25°, elevation 12°)
        azimuth = math.radians(25.0)
        elevation = math.radians(12.0)
        dir_vec = Vector((
            math.cos(elevation) * math.sin(azimuth),
            math.cos(elevation) * math.cos(azimuth),
            math.sin(elevation)
        ))
        # Distance so that max_extent fills ~80% of frame with orthographic scale
        # For orthographic camera, ortho_scale equals the width of the view in world units.
        ortho_scale = max_extent * 2.5  # 2.5 factor gives ~80% fill (since max_extent is half-extent)
        # Camera position offset along view direction (distance doesn't matter for ortho)
        cam_loc = center + dir_vec * 10.0
        # Create camera
        cam_data = bpy.data.cameras.new(name='IconCam')
        cam_data.type = 'ORTHO'
        cam_data.ortho_scale = ortho_scale
        cam_obj = bpy.data.objects.new('IconCam', cam_data)
        bpy.context.scene.collection.objects.link(cam_obj)
        bpy.context.scene.camera = cam_obj
        cam_obj.location = cam_loc
        # Point camera at center
        direction = center - cam_loc
        rot_quat = direction.to_track_quat('-Z', 'Y')
        cam_obj.rotation_euler = rot_quat.to_euler()

        # Lights: warm key (upper-left-front) and cool rim (behind-right)
        # Key light
        key_light_data = bpy.data.lights.new(name='KeyLight', type='AREA')
        key_light_data.color = (1.0, 0.85, 0.6)
        key_light_data.energy = 1500.0
        key_light_data.size = 2.0
        key_light_obj = bpy.data.objects.new('KeyLight', key_light_data)
        bpy.context.scene.collection.objects.link(key_light_obj)
        key_light_obj.location = center + Vector([-2.0, -2.0, 3.0])
        # Point at center
        dir_key = center - key_light_obj.location
        key_light_obj.rotation_euler = dir_key.to_track_quat('-Z', 'Y').to_euler()

        # Rim light
        rim_light_data = bpy.data.lights.new(name='RimLight', type='AREA')
        rim_light_data.color = (0.8, 0.9, 1.0)
        rim_light_data.energy = 800.0
        rim_light_data.size = 1.5
        rim_light_obj = bpy.data.objects.new('RimLight', rim_light_data)
        bpy.context.scene.collection.objects.link(rim_light_obj)
        rim_light_obj.location = center + Vector([2.0, 1.0, -1.5])
        dir_rim = center - rim_light_obj.location
        rim_light_obj.rotation_euler = dir_rim.to_track_quat('-Z', 'Y').to_euler()

        # Render settings
        scene = bpy.context.scene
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

    print('\n'.join(report))

if __name__ == '__main__':
    main()