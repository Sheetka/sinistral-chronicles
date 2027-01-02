"""
scripts/blender/build_outfit_cc0.py - T0182: Quaternius CC0 base outfits
(Peasant = Light Armour, Ranger = Medium Armour) fitted to the 65-bone
hero_cc0 skeleton.

  blender --factory-startup --background --python scripts/blender/build_outfit_cc0.py
  blender --factory-startup --background --python scripts/blender/build_outfit_cc0.py -- --outfit ranger

Source (glTF + .bin, same folder):
  assets/cc0/quaternius/modular_outfits_fantasy/Modular Character Outfits - Fantasy[Standard]/
    Exports/glTF (Godot-Unreal)/Outfits/Male_<Outfit>.gltf

Outputs:
  assets/models/outfit_<outfit>.glb (+ .js via scripts/convert-3d-model.js)
  assets/previews/outfit_<outfit>.png (512x512, lit, pixel-gated)

Notes:
  - Outfit glTFs carry the same 65-joint skeleton as hero_cc0 and no animations,
    so they ship mesh-only and ride hero_cc0's armature in game.
  - Material is folded to the single tint slot `armor` (Bronze/Iron/Steel tiers
    stay a runtime colour multiply, no extra meshes).
  - BaseColor atlas comes from assets/cc0/darkgothic/ (dark-gothic pass),
    downscaled to 1024 px; Normal/ORM downscaled to 512 px; exported as JPEG q85.
"""

import math
import os
import sys
import functools

import bpy
import numpy as np
from mathutils import Vector

print = functools.partial(print, flush=True)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PACK = os.path.join(
    ROOT, "assets", "cc0", "quaternius", "modular_outfits_fantasy",
    "Modular Character Outfits - Fantasy[Standard]",
    "Exports", "glTF (Godot-Unreal)", "Outfits")
DARK = os.path.join(
    ROOT, "assets", "cc0", "darkgothic", "modular_outfits_fantasy",
    "Modular Character Outfits - Fantasy[Standard]",
    "Exports", "glTF (Godot-Unreal)", "Outfits")

OUTFITS = {
    "peasant": {"file": "Male_Peasant", "label": "Light Armour", "tier": "light"},
    "ranger": {"file": "Male_Ranger", "label": "Medium Armour", "tier": "medium"},
}

BASE_TEX = 1024
AUX_TEX = 512


def _srgb(c):
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1.0 / 2.4) - 0.055)


def prep_textures(outfit):
    """Swap in the dark-gothic BaseColor atlas + downscale every atlas."""
    for img in list(bpy.data.images):
        if img.size[0] == 0:
            continue
        name = img.name
        if "BaseColor" in name:
            base = name if name.endswith(".png") else name + ".png"
            dark = os.path.join(DARK, base)
            if os.path.exists(dark):
                img.filepath = dark
                img.reload()
                print("  BaseColor -> darkgothic", base)
            target = BASE_TEX
        else:
            target = AUX_TEX
        if max(img.size) > target:
            img.scale(target, target)
        print("  tex %-28s %dx%d" % (name, img.size[0], img.size[1]))


def build(outfit):
    meta = OUTFITS[outfit]
    src = os.path.join(PACK, meta["file"] + ".gltf")
    out_glb = os.path.join(ROOT, "assets", "models", "outfit_%s.glb" % outfit)
    preview = os.path.join(ROOT, "assets", "previews", "outfit_%s.png" % outfit)
    print("== outfit_%s (%s) <- %s" % (outfit, meta["label"], src))

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    scn = bpy.context.scene

    # Normalize rest-pose scale and axes to match body_a/body_b (fixes 100× explosion on mount)
    arm = next((o for o in scn.objects if o.type == "ARMATURE"), None)
    if arm:
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.transform_apply(scale=True, rotation=True)

    # Ensure all meshes also have transforms applied
    for o in scn.objects:
        if o.type == "MESH":
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(scale=True, rotation=True)
    if arm is None:
        raise RuntimeError("outfit gltf has no armature: " + src)
    print("  armature %s  bones=%d" % (arm.name, len(arm.data.bones)))
    print("  meshes:", [o.name for o in scn.objects if o.type == "MESH"])
    for o in list(scn.objects):
        if o.type == "MESH" and not any(m.type == "ARMATURE" for m in o.modifiers):
            print("  dropped stray (unskinned)", o.name)
            bpy.data.objects.remove(o, do_unlink=True)

    prep_textures(outfit)
    mats = [m for m in bpy.data.materials if m.users]
    if not mats:
        raise RuntimeError("outfit gltf has no materials")
    mat = mats[0]
    for m in mats[1:]:
        print("  material merge", m.name, "->", mat.name)
        bpy.data.materials.remove(m)
    for o in scn.objects:
        if o.type != "MESH":
            continue
        for i in range(len(o.material_slots)):
            o.material_slots[i].material = mat
    mat.name = "armor"
    print("  materials: armor only")

    tris = 0
    for o in scn.objects:
        if o.type == "MESH":
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    print("  tris=%d" % tris)

    os.makedirs(os.path.dirname(out_glb), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=out_glb, export_format="GLB", export_apply=True,
        export_animations=False, export_skins=True, export_yup=True,
        export_texcoords=True, export_normals=True, export_tangents=True,
        export_materials="EXPORT", export_image_format="JPEG",
        export_jpeg_quality=85)
    print("  exported", out_glb, "%.1f KB" % (os.path.getsize(out_glb) / 1024.0))
    render_preview(scn, preview)


def render_preview(scn, preview):
    """512x512 lit preview: silhouette auto-fit + mandatory pixel gate."""
    os.makedirs(os.path.dirname(preview), exist_ok=True)
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = 24
    scn.render.resolution_x = 512
    scn.render.resolution_y = 512
    scn.render.resolution_percentage = 100
    scn.render.image_settings.file_format = "PNG"
    scn.render.image_settings.color_mode = "RGBA"
    scn.view_settings.view_transform = "Standard"
    scn.render.film_transparent = True
    if scn.world is None:
        scn.world = bpy.data.worlds.new("PrevWorld")
    scn.world.use_nodes = True
    bg = scn.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.62, 0.64, 0.68, 1.0)

    def sun(n, d, e, col):
        ld = bpy.data.lights.new(n, "SUN")
        ld.energy = e
        ld.angle = math.radians(8.0)
        ld.color = col
        o = bpy.data.objects.new(n, ld)
        scn.collection.objects.link(o)
        o.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler()
        return o

    sun("Key", (-0.5, -0.7, -0.6), 4.0, (1.0, 0.9, 0.72))
    sun("Fill", (0.8, -0.3, -0.2), 1.5, (0.72, 0.80, 1.0))
    sun("Rim", (0.2, 0.85, -0.4), 2.5, (0.82, 0.90, 1.0))

    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in scn.objects:
        if o.type != "MESH":
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        for v in me.vertices:
            pts.append(ev.matrix_world @ v.co)
        ev.to_mesh_clear()
    xs = [p.x for p in pts]; ys = [p.y for p in pts]; zs = [p.z for p in pts]
    center = Vector(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2))
    span = max(max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs))
    cd = bpy.data.cameras.new("PreviewCam")
    cd.type = "ORTHO"
    cd.ortho_scale = span * 1.35
    cd.clip_start = 0.01
    cd.clip_end = 100.0
    co = bpy.data.objects.new("PreviewCam", cd)
    scn.collection.objects.link(co)
    co.location = center + Vector((0.45, -1.0, 0.12)).normalized() * (span * 3.0)
    co.rotation_euler = (center - co.location).to_track_quat("-Z", "Y").to_euler()
    scn.camera = co
    tmp = preview + ".tmp.png"

    def mask_of(p):
        im = bpy.data.images.load(p)
        ww, hh = im.size
        arr = np.array(im.pixels, dtype=np.float32).reshape(hh, ww, 4)
        bpy.data.images.remove(im, do_unlink=True)
        return arr[..., 3] > 0.5, ww, hh

    for attempt in range(4):
        scn.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        m, w, h = mask_of(tmp)
        if not m.any():
            cd.ortho_scale *= 0.5
            continue
        yp, xp = np.where(m)
        bxc = (xp.min() + xp.max() + 1) / 2.0 / w
        byc = (yp.min() + yp.max() + 1) / 2.0 / h
        bw = (xp.max() - xp.min() + 1) / float(w)
        bh = (yp.max() - yp.min() + 1) / float(h)
        border = bool(xp.min() == 0 or yp.min() == 0 or xp.max() == w - 1 or yp.max() == h - 1)
        print("  frame pass %d: cover=%.1f%% bbox=%.2fx%.2f border=%s"
              % (attempt, m.mean() * 100, bw, bh, border))
        fit = 0.90 / max(bw, bh)
        if abs(fit - 1.0) < 0.06 and abs(bxc - 0.5) < 0.02 and abs(byc - 0.5) < 0.02 and not border:
            break
        cd.ortho_scale /= fit
        q = co.matrix_world.to_quaternion()
        co.location = co.location + q @ Vector((1, 0, 0)) * ((bxc - 0.5) * cd.ortho_scale) \
            + q @ Vector((0, 1, 0)) * ((byc - 0.5) * cd.ortho_scale)
        bpy.context.view_layer.update()

    img = bpy.data.images.load(tmp)
    w, h = img.size
    px = np.array(img.pixels, dtype=np.float32).reshape(h, w, 4)

    # Mandatory render pixel gate (.clinerules/02-3d-art-audio.md) on the alpha mask.
    amask = px[..., 3] > 0.5
    rgb = _srgb(px[..., :3])
    lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    mean_b = float(lum[amask].mean()) * 255 if amask.any() else 0.0
    cover = float(amask.mean())
    ys2, xs2 = np.where(amask)
    border2 = bool(xs2.size) and bool(xs2.min() == 0 or ys2.min() == 0
                                      or xs2.max() == w - 1 or ys2.max() == h - 1)
    print("  preview check: mean=%.1f/255 cover=%.1f%% border=%s" % (mean_b, cover * 100, border2))
    if mean_b < 25.0:
        raise RuntimeError("preview mean brightness %.1f < 25/255" % mean_b)
    if cover < 0.10 or cover > 0.90:
        raise RuntimeError("preview coverage %.1f%% outside 10-90%%" % (cover * 100))
    if border2:
        raise RuntimeError("preview model touches the image border")

    a = px[..., 3:4]
    grey = np.array([0.55, 0.57, 0.61], dtype=np.float32)
    px[..., :3] = px[..., :3] * a + grey * (1.0 - a)
    px[..., 3] = 1.0
    img.pixels = px.flatten().tolist()
    img.save_render(filepath=preview, scene=scn)
    bpy.data.images.remove(img, do_unlink=True)
    try:
        os.remove(tmp)
    except OSError:
        pass
    print("  preview OK", preview)


def main():
    raw = sys.argv
    argv = raw[raw.index("--") + 1:] if "--" in raw else []
    names = list(OUTFITS.keys())
    if "--outfit" in argv:
        names = [argv[argv.index("--outfit") + 1]]
    for n in names:
        build(n)
    print("DONE")


main()
