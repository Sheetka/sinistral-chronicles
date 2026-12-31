"""
scripts/blender/build_cat_somali.py - T0190: replace cat_orange with the Sketchfab
Somali Cat (CC-BY, "Somali Cat Animated ver 1.2" by DreamNoms).
Source: assets/cc0/sketchfab_cat/somali_cat_src.glb (staged)

  Blender 5.3.1 --factory-startup --background --python scripts/blender/build_cat_somali.py

Pipeline:
  1. import the source GLB (35-joint rig, 5 clips, skinned body + tail)
  2. delete stray Sketchfab stand meshes (Cube_41 / Icosphere)
  3. slim the tail 0.65x(base)..0.55x(tip) radially around the 4-bone tail chain
     (rig / weights / animations untouched)
  4. ground feet at Z=0, uniform scale so shoulder height ~0.34 m
  5. rebuild NLA tracks idle/walk/sit_down/sit_idle/stand_up with
     strip.action_slot = act.slots[0] (Blender 5.3 slotted actions)
  6. export assets/models/cat_orange.glb (NLA_TRACKS, sampled)
  7. render 512x512 side-profile preview -> assets/previews/cat_somali_preview.png
"""

import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(ROOT, "assets", "cc0", "sketchfab_cat", "somali_cat_src.glb")
OUT_GLB = os.path.join(ROOT, "assets", "models", "cat_orange.glb")
PREVIEW = os.path.join(ROOT, "assets", "previews", "cat_somali_preview.png")

TAIL_BONES = ("TailBase_11", "TailBaseMiddle_10", "TailTipMiddle_9", "TailTip_8")
TAIL_BASE_W = 0.65   # radial scale at tail base
TAIL_TIP_W = 0.55    # radial scale at tail tip

CLIP_MAP = [
    ("Idle", "idle"),
    ("WalkClean", "walk"),
    ("SitDown", "sit_down"),
    ("SittingIdle", "sit_idle"),
    ("StandUp", "stand_up"),
]

def vprint(*a):
    import sys
    print(*a)
    sys.stdout.flush()

def delete_junk(scene):
    doomed = []
    for o in scene.objects:
        n = o.name.lower()
        if "cube" in n or "icosphere" in n or "plane" in n or "ground" in n:
            doomed.append(o)
        elif o.type == "MESH" and len(o.data.vertices) > 0:
            # Flat slab guard: drop sketchfab studio floors (e.g. Object_54,
            # 8.8 x 8.8 x 0.05 units) that are not named cube/plane/ground.
            # o.dimensions is world-space (includes object scale).
            sx, sy, sz = o.dimensions
            long_xy = max(sx, sy)
            if long_xy > 5.0 and long_xy > 5.0 * (sz + 1e-6) and min(sx, sy) > 5.0 * (sz + 1e-6):
                doomed.append(o)
    for o in doomed:
        vprint("  delete junk:", o.name)
        bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.materials):
        if m.users == 0:
            bpy.data.materials.remove(m)

def pose_bone_head(arm, bone_name):
    ab = arm.data.bones[bone_name]
    return arm.matrix_world @ ab.matrix_local.translation
def slim_tail(scene):
    """Shrink tail-mesh vertices radially around the tail bone chain."""
    arm = next(o for o in scene.objects if o.type == "ARMATURE")
    chain = [pose_bone_head(arm, b) for b in TAIL_BONES]
    base, tip = chain[0], chain[-1]
    axis = tip - base
    alen = axis.length
    axis_n = axis / alen if alen > 0 else Vector((0.0, 0.0, 1.0))
    touched = 0
    for o in scene.objects:
        if o.type != "MESH":
            continue
        if not any(vg.name in TAIL_BONES for vg in o.vertex_groups):
            continue
        vprint("  slimming tail mesh:", o.name)
        me = o.data
        for v in me.vertices:
            w = 0.0
            for g in v.groups:
                vg = o.vertex_groups[g.group]
                if vg.name in TAIL_BONES:
                    w += g.weight
            if w <= 0.01:
                continue
            p = o.matrix_world @ v.co
            t = (p - base).dot(axis_n)
            t = max(0.0, min(1.0, t / alen))
            s = TAIL_BASE_W + (TAIL_TIP_W - TAIL_BASE_W) * t
            seg = base + axis_n * (t * alen)
            rad = p - seg
            new_p = seg + rad * s
            v.co = o.matrix_world.inverted() @ new_p
            touched += 1
    vprint("  tail verts shrunk:", touched)

def ground_and_scale(scene):
    arm = next(o for o in scene.objects if o.type == "ARMATURE")
    meshes = [o for o in scene.objects if o.type == "MESH"]
    dg = bpy.context.evaluated_depsgraph_get()
    zs = []
    for o in meshes:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        for v in me.vertices:
            zs.append((ev.matrix_world @ v.co).z)
        ev.to_mesh_clear()
    zmin = min(zs)
    shoulder = pose_bone_head(arm, "Collarbone_28").z
    target = 0.34
    s = target / max(shoulder - zmin, 1e-6)
    vprint("  raw zmin %.3f shoulder %.3f -> scale %.4f" % (zmin, shoulder, s))
    arm.scale = (s, s, s)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    zs = []
    for o in meshes:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        for v in me.vertices:
            zs.append((ev.matrix_world @ v.co).z)
        ev.to_mesh_clear()
    zmin = min(zs)
    arm.location.z -= zmin
    bpy.context.view_layer.update()
    vprint("  grounded, delta %.3f" % -zmin)
def rebuild_nla(arm):
    """One NLA track per game clip; strip.action_slot = act.slots[0] (Blender 5.3)."""
    ad = arm.animation_data
    if ad is None:
        ad = arm.animation_data_create()
    for t in list(ad.nla_tracks):
        ad.nla_tracks.remove(t)
    ad.action = None
    for src_name, game_name in CLIP_MAP:
        act = bpy.data.actions.get(src_name)
        if act is None:
            raise RuntimeError("missing source action " + src_name)
        act.name = game_name
        act.use_fake_user = True
        track = ad.nla_tracks.new()
        track.name = game_name
        strip = track.strips.new(act.name, int(act.frame_range[0]), act)
        try:
            strip.action_slot = act.slots[0]
        except Exception as e:
            vprint("  slot warn", game_name, e)
    ad.nla_tracks[0].mute = False
    for t in ad.nla_tracks:
        vprint("  track %-10s strips=%d" % (t.name, len(t.strips)))


def _lin_to_srgb(c):
    import numpy as np
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1.0 / 2.4) - 0.055)


def assert_preview_pixels(path):
    """Mandatory render gate (.clinerules/02-3d-art-audio.md): fail loudly on a
    black / empty / cropped preview (flat grey backdrop is the background)."""
    import numpy as np
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels, dtype=np.float32).reshape(h, w, 4)
    srgb = _lin_to_srgb(px[..., :3])
    bg = np.median(srgb.reshape(-1, 3), axis=0)
    mask = np.abs(srgb - bg).max(axis=2) > 0.06
    cover = float(mask.mean())
    lum = 0.2126 * srgb[..., 0] + 0.7152 * srgb[..., 1] + 0.0722 * srgb[..., 2]
    mean_b = float(lum[mask].mean()) * 255.0 if mask.any() else 0.0
    ys, xs = np.where(mask)
    border = bool(xs.size) and bool(xs.min() == 0 or ys.min() == 0 or xs.max() == w - 1 or ys.max() == h - 1)
    vprint("  preview check: mean=%.1f/255 cover=%.1f%% border=%s" % (mean_b, cover * 100.0, border))
    bpy.data.images.remove(img, do_unlink=True)
    if mean_b < 25.0:
        raise RuntimeError("preview mean brightness %.1f < 25/255 (black silhouette)" % mean_b)
    if cover < 0.10 or cover > 0.90:
        raise RuntimeError("preview coverage %.1f%% outside 10-90%% (empty / cropped model)" % (cover * 100.0))
    if border:
        raise RuntimeError("preview model touches the image border (cropped)")


def render_preview(scene):
    """512x512 side-profile still of the rest pose, auto-framed + pixel-gated."""
    os.makedirs(os.path.dirname(PREVIEW), exist_ok=True)
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = 32
    scn.cycles.use_denoising = False
    scn.render.resolution_x = 512
    scn.render.resolution_y = 512
    # Render transparent, then composite over the flat grey backdrop so the
    # silhouette can be measured (alpha mask) for the pixel gate.
    scn.render.film_transparent = True
    scn.render.image_settings.file_format = "PNG"
    scn.render.image_settings.color_mode = "RGBA"
    scn.view_settings.view_transform = "Standard"
    if scn.world is None:
        scn.world = bpy.data.worlds.new("PrevWorld")
    scn.world.use_nodes = True
    bg = scn.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.78, 0.80, 0.84, 1.0)
    sun_d = bpy.data.lights.new("Sun", "SUN")
    sun_d.energy = 3.0
    sun_d.angle = math.radians(6.0)
    sun = bpy.data.objects.new("Sun", sun_d)
    scn.collection.objects.link(sun)
    sun.rotation_euler = Vector((0.6, 0.0, 0.6)).to_track_quat("-Z", "Y").to_euler()
    arm = next(o for o in scene.objects if o.type == "ARMATURE")
    dg = bpy.context.evaluated_depsgraph_get()
    xs = []
    ys = []
    zs = []
    for o in scene.objects:
        if o.type != "MESH":
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        for v in me.vertices:
            p = ev.matrix_world @ v.co
            xs.append(p.x); ys.append(p.y); zs.append(p.z)
        ev.to_mesh_clear()
    # Auto-frame on the cat's world bounding-box centre (side profile from +X),
    # then refine against the rendered alpha silhouette (max 4 passes).
    cx = (min(xs) + max(xs)) / 2.0
    cy = (min(ys) + max(ys)) / 2.0
    cz = (min(zs) + max(zs)) / 2.0
    center = Vector((cx, cy, cz))
    span_y = max(ys) - min(ys)
    span_z = max(zs) - min(zs)
    cam_d = bpy.data.cameras.new("Cam")
    cam_d.type = "ORTHO"
    cam_d.ortho_scale = max(span_y, span_z) * 1.35
    cam_d.clip_start = 0.01
    cam_d.clip_end = 100.0
    cam = bpy.data.objects.new("Cam", cam_d)
    scn.collection.objects.link(cam)
    cam.location = Vector((max(xs) + 1.5, cy, cz))
    cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
    scn.camera = cam
    # Aim the sun from the camera side so the visible profile is lit.
    sun.rotation_euler = Vector((-0.6, 0.25, -0.7)).to_track_quat("-Z", "Y").to_euler()
    tmp = PREVIEW + ".tmp.png"
    import numpy as np

    def _alpha_mask():
        im = bpy.data.images.load(tmp)
        ww, hh = im.size
        arr = np.array(im.pixels, dtype=np.float32).reshape(hh, ww, 4)
        bpy.data.images.remove(im, do_unlink=True)
        return arr[..., 3] > 0.5, ww, hh

    for attempt in range(4):
        scn.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        m, w, h = _alpha_mask()
        if not m.any():
            cam_d.ortho_scale *= 0.5
            continue
        ys_px, xs_px = np.where(m)
        cover = float(m.mean())
        bxc = (xs_px.min() + xs_px.max() + 1) / 2.0 / float(w)
        byc = (ys_px.min() + ys_px.max() + 1) / 2.0 / float(h)
        bw = (xs_px.max() - xs_px.min() + 1) / float(w)
        bh = (ys_px.max() - ys_px.min() + 1) / float(h)
        border_hit = bool(xs_px.min() == 0 or ys_px.min() == 0
                          or xs_px.max() == w - 1 or ys_px.max() == h - 1)
        vprint("  frame pass %d: cover=%.1f%% bbox=%.2fx%.2f center=(%.2f,%.2f) border=%s"
               % (attempt, cover * 100.0, bw, bh, bxc, byc, border_hit))
        largest = max(bw, bh)
        fit = 0.78 / max(largest, 1e-4)          # want the bbox to fill ~78% of the frame
        if abs(fit - 1.0) < 0.06 and abs(bxc - 0.5) < 0.02 and abs(byc - 0.5) < 0.02 and not border_hit:
            break
        cam_d.ortho_scale /= fit                  # bigger ortho_scale = smaller model
        q = cam.matrix_world.to_quaternion()
        right = q @ Vector((1.0, 0.0, 0.0))
        up = q @ Vector((0.0, 1.0, 0.0))
        cam.location = cam.location + right * ((bxc - 0.5) * cam_d.ortho_scale) \
            + up * ((byc - 0.5) * cam_d.ortho_scale)
        bpy.context.view_layer.update()
    # Composite the transparent render over the flat grey backdrop.
    img = bpy.data.images.load(tmp)
    w, h = img.size
    px = np.array(img.pixels, dtype=np.float32).reshape(h, w, 4)
    alpha = px[..., 3:4]
    grey = np.array([0.55, 0.57, 0.61], dtype=np.float32)
    px[..., :3] = px[..., :3] * alpha + grey * (1.0 - alpha)
    px[..., 3] = 1.0
    img.pixels = px.flatten().tolist()
    img.save_render(filepath=PREVIEW, scene=scn)
    bpy.data.images.remove(img, do_unlink=True)
    try:
        os.remove(tmp)
    except OSError:
        pass
    assert_preview_pixels(PREVIEW)


def report():
    import json
    import struct
    with open(OUT_GLB, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    anims = js.get("animations", [])
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"] // 3
    vprint("GLB %.1f KB  %d tris  %d clips" % (len(data) / 1024.0, tris, len(anims)))
    ok = True
    for a in anims:
        acc = js["accessors"][a["samplers"][0]["input"]]
        keys = acc["count"]
        dur = acc.get("max", [0])[0] - acc.get("min", [0])[0]
        vprint("  clip %-10s ch %2d keys %3d  %.2f s" % (a["name"], len(a["channels"]), keys, dur))
        if keys <= 10:
            ok = False
    if not ok:
        raise RuntimeError("a clip has <= 10 keyframes")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    if "--preview-only" in sys.argv:
        # Re-render only the 512x512 preview from the shipped cat_orange.glb.
        vprint("preview-only: importing", OUT_GLB)
        bpy.ops.import_scene.gltf(filepath=OUT_GLB)
        bpy.context.view_layer.update()
        render_preview(bpy.context.scene)
        vprint("DONE (preview only)")
        return
    scene.render.fps = 24
    scene.render.fps_base = 1.0
    vprint("importing", SRC)
    bpy.ops.import_scene.gltf(filepath=SRC)
    bpy.context.view_layer.update()
    delete_junk(scene)
    slim_tail(scene)
    ground_and_scale(scene)
    arm = next(o for o in scene.objects if o.type == "ARMATURE")
    rebuild_nla(arm)
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    vprint("exporting", OUT_GLB)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB, export_format="GLB",
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_optimize_animation_size=False,
        export_anim_slide_to_zero=True,
        export_morph=False, export_skins=True,
        export_yup=True, export_apply=False)
    report()
    render_preview(scene)
    vprint("DONE")


main()
