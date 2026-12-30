"""
scripts/blender/refine_body_a.py - T0177 (Body A painterly pass, headless)

Refines assets/raw/body_a_rigged.glb in place without touching the rig contract
(17-bone CharRig, weights, id_*/eq_*/weapon nodes, 12 clips, 9 tint slot names):

  1. Waistband cleanup - bisect the body mesh at the briefs top edge so the
     undershorts band has one clean horizontal edge (no jagged per-triangle top).
  2. UV unwrap - the decimated MPFB body lost its UV layer; Smart UV Project
     gives the bake a home.
  3. Bake (Cycles CPU) an AO pass + a Geometry.Pointiness (cavity) pass at
     1024x1024 (body only - equipment hidden from the bake).
  4. Compose (numpy) a dark-fantasy skin base colour: AO creases + cavity
     darkening + painterly brushstroke grain + low-frequency tone drift,
     written to assets/raw/body_a_skin_1024.png (via ffmpeg rawvideo -> PNG).
  5. The `skin` material gains that base colour texture (roughness 0.72).
  6. Export assets/raw/body_a_rigged.glb + 512x512 preview
     assets/previews/body_a_refined.png.

Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --factory-startup --background --python "C:/Users/patri/sinistral-chronicles-dev2/scripts/blender/refine_body_a.py"
Then:
  node scripts/convert-3d-model.js assets/raw/body_a_rigged.glb
  node scripts/convert-3d-model.js --check assets/raw/body_a_rigged.glb
"""
import os
import shutil
import subprocess

import bmesh
import bpy
import numpy as np
from mathutils import Vector

ROOT = "C:/Users/patri/sinistral-chronicles-dev2"
GLB = ROOT + "/assets/raw/body_a_rigged.glb"
TEX_OUT = ROOT + "/assets/raw/body_a_skin_1024.png"
PREVIEW = ROOT + "/assets/previews/body_a_refined.png"
TMP = ROOT + "/.tmp.drive-t0177"

TEX = 1024
BAKE_SAMPLES = 24
SKIN_SRGB = (0.80, 0.63, 0.51)
AO_FLOOR = 0.42
CAV_FLOOR = 0.80
GRAIN_AMP = 0.055
DRIFT_AMP = 0.045


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def find_ffmpeg():
    exe = shutil.which("ffmpeg")
    if not exe:
        raise SystemExit("ffmpeg not found on PATH")
    return exe


def get_body():
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    body = max(meshes, key=lambda o: len(o.data.vertices))
    return body


def set_pose_position(mode):
    """Bake + preview must see the rest A-pose, not whatever action the glTF import left active."""
    for arm in bpy.data.objects:
        if arm.type == "ARMATURE":
            arm.data.pose_position = mode


def clean_waistband(body):
    me = body.data
    grip = [i for i, m in enumerate(me.materials) if m and m.name == "grip"]
    if not grip:
        raise SystemExit("grip material slot missing on %s" % body.name)
    grip_idx = grip[0]
    skin_idx = [i for i, m in enumerate(me.materials) if m and m.name == "skin"][0]
    mw = body.matrix_world
    inv = mw.inverted()
    zs, xs, ys = [], [], []
    for p in me.polygons:
        if p.material_index != grip_idx:
            continue
        c = mw @ p.center
        zs.append(c.z)
        xs.append(c.x)
        ys.append(c.y)
    if not zs:
        raise SystemExit("no grip (briefs) faces found")
    z_waist = max(zs)
    z_bot = min(zs)
    x_max = max(abs(x) for x in xs)
    y_min = min(ys)
    y_max = max(ys)
    print("briefs before: %d faces | z %.3f..%.3f | x +-%.3f | y %.3f..%.3f" % (len(zs), z_bot, z_waist, x_max, y_min, y_max))
    bm = bmesh.new()
    bm.from_mesh(me)
    plane_co = inv @ Vector((0.0, 0.0, z_waist))
    plane_no = (inv.to_3x3() @ Vector((0.0, 0.0, 1.0))).normalized()
    geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=plane_co, plane_no=plane_no)
    bm.faces.ensure_lookup_table()
    eps = 1e-4
    n_grip = 0
    for f in bm.faces:
        c = mw @ f.calc_center_median()
        inside = (c.z >= z_bot - eps and c.z <= z_waist + eps and abs(c.x) <= x_max + eps and (y_min - eps) <= c.y <= (y_max + eps))
        if inside:
            f.material_index = grip_idx
            n_grip += 1
        elif f.material_index == grip_idx:
            f.material_index = skin_idx
    bm.to_mesh(me)
    bm.free()
    me.update()
    print("briefs after: %d faces (clean bisect at z %.3f), body polys %d" % (n_grip, z_waist, len(me.polygons)))
    return z_waist


def unwrap(body):
    me = body.data
    bpy.ops.object.select_all(action="DESELECT")
    body.hide_viewport = False
    body.hide_set(False)
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    try:
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004, area_weight=0.0,
                                 correct_aspect=True, scale_to_bounds=False)
    except TypeError:
        bpy.ops.uv.smart_project()
    bpy.ops.object.mode_set(mode="OBJECT")
    print("UV layers: %s" % [l.name for l in me.uv_layers])


def bake_passes(body):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = BAKE_SAMPLES
    scene.render.bake.margin = 16
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    for o in bpy.data.objects:
        if o.type == "MESH" and o is not body:
            o.hide_render = True

    set_pose_position("REST")
    mat = bpy.data.materials.new("_t0177_bake")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(emit.outputs[0], out.inputs[0])
    tex = nt.nodes.new("ShaderNodeTexImage")
    nt.nodes.active = tex
    tex.select = True

    me = body.data
    me.materials.append(mat)
    slot = len(me.materials) - 1
    saved = [p.material_index for p in me.polygons]
    for p in me.polygons:
        p.material_index = slot

    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    bpy.context.view_layer.objects.active = body

    img_ao = bpy.data.images.new("t0177_ao", TEX, TEX, alpha=False, float_buffer=True)
    img_ao.colorspace_settings.name = "Non-Color"
    tex.image = img_ao
    nt.nodes.active = tex
    bpy.ops.object.bake(type="AO", margin=16, use_clear=True)
    print("bake AO done")

    img_curv = bpy.data.images.new("t0177_curv", TEX, TEX, alpha=False, float_buffer=True)
    img_curv.colorspace_settings.name = "Non-Color"
    tex.image = img_curv
    nt.nodes.active = tex
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    nt.links.new(geo.outputs["Pointiness"], emit.inputs["Color"])
    bpy.ops.object.bake(type="EMIT", margin=16, use_clear=True)
    print("bake pointiness done")

    for p, i in zip(me.polygons, saved):
        p.material_index = i
    me.materials.pop(index=slot)
    bpy.data.materials.remove(mat)
    set_pose_position("POSE")
    return img_ao, img_curv


def _px(img):
    w, h = img.size[0], img.size[1]
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    return buf.reshape(h, w, 4)


def _srgb_to_lin(c):
    c = np.asarray(c, dtype=np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def _lin_to_srgb(c):
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * (c ** (1.0 / 2.4)) - 0.055)


def _stroke_grain(w, h, seed):
    rng = np.random.default_rng(seed)
    n = (rng.random((h, w), dtype=np.float32) * 2.0 - 1.0)
    for _ in range(3):
        n = (np.roll(n, 1, 1) + n + np.roll(n, -1, 1)) / 3.0
    n = (np.roll(n, 1, 0) + n + np.roll(n, -1, 0)) / 3.0
    return n / (float(np.abs(n).max()) + 1e-6)


def _tone_drift(w, h, seed):
    rng = np.random.default_rng(seed)
    small = rng.random((8, 8), dtype=np.float32) * 2.0 - 1.0
    big = np.repeat(np.repeat(small, h // 8, axis=0), w // 8, axis=1)
    for _ in range(6):
        big = (np.roll(big, 1, 1) + big + np.roll(big, -1, 1)) / 3.0
        big = (np.roll(big, 1, 0) + big + np.roll(big, -1, 0)) / 3.0
    return big / (float(np.abs(big).max()) + 1e-6)


def compose_texture(img_ao, img_curv):
    if os.path.isdir(TMP):
        shutil.rmtree(TMP)
    os.makedirs(TMP, exist_ok=True)
    ao = np.clip(_px(img_ao)[:, :, :3].mean(axis=2), 0.0, 1.0)
    cu = np.clip(_px(img_curv)[:, :, :3].mean(axis=2), 0.0, 1.0)
    h, w = ao.shape
    print("AO mean %.3f | pointiness mean %.3f" % (float(ao.mean()), float(cu.mean())))
    ao_f = AO_FLOOR + (1.0 - AO_FLOOR) * ao
    cav = np.clip(0.5 + (cu - 0.5) * 2.2, 0.0, 1.0)
    cav_f = CAV_FLOOR + (1.0 - CAV_FLOOR) * cav
    grain_f = 1.0 + GRAIN_AMP * _stroke_grain(w, h, 1771)
    drift = _tone_drift(w, h, 1772)
    drift_f = np.stack([1.0 + DRIFT_AMP * drift, 1.0 + DRIFT_AMP * drift * 0.35, 1.0 - DRIFT_AMP * drift * 0.55], axis=2)
    base_lin = _srgb_to_lin(SKIN_SRGB).reshape(1, 1, 3)
    f = (ao_f * cav_f * grain_f)[:, :, None] * drift_f
    lin = np.clip(base_lin * f, 0.0, 1.0)
    srgb = _lin_to_srgb(lin)
    rgba = np.empty((h, w, 4), dtype=np.uint8)
    rgba[:, :, :3] = (srgb * 255.0 + 0.5).astype(np.uint8)
    rgba[:, :, 3] = 255
    raw_path = os.path.join(TMP, "skin.rgba")
    with open(raw_path, "wb") as fh:
        fh.write(rgba[::-1].tobytes())
    ffmpeg = find_ffmpeg()
    res = subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba",
                          "-s", "%dx%d" % (w, h), "-i", raw_path, "-frames:v", "1", TEX_OUT],
                         capture_output=True, text=True)
    if res.returncode != 0:
        raise SystemExit("ffmpeg compose failed: %s" % res.stderr)
    print("wrote %s (%d bytes) | mean rgb %.3f" % (TEX_OUT, os.path.getsize(TEX_OUT), float(srgb.mean())))
    shutil.rmtree(TMP, ignore_errors=True)


def assign_texture():
    mat = bpy.data.materials.get("skin")
    if mat is None:
        raise SystemExit("skin material not found")
    img = bpy.data.images.load(TEX_OUT)
    img.name = "body_a_skin_1024"
    img.colorspace_settings.name = "sRGB"
    nt = mat.node_tree
    bsdf = None
    for n in nt.nodes:
        if n.type == "BSDF_PRINCIPLED":
            bsdf = n
            break
    if bsdf is None:
        raise SystemExit("skin material has no Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.location = (bsdf.location.x - 320, bsdf.location.y)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.72
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = 0.0
    img.pack()
    users = [o.name for o in bpy.data.objects if o.type == "MESH" and any(m and m.name == "skin" for m in o.data.materials)]
    print("skin texture assigned | meshes using skin: %s" % users)


def export_glb(path):
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.hide_render = False
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_extras=True,
        export_animations=True,
        export_nla_strips=False,
        export_frame_step=1,
        export_frame_range=False,
        export_apply=True,
        export_skins=True,
        export_morph=False,
        export_lights=False,
        export_cameras=False,
    )
    print("Exported %s (%d bytes)" % (path, os.path.getsize(path)))


def setup_preview(target, out_path):
    for obj in list(bpy.data.objects):
        if obj.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(obj, do_unlink=True)
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.data.type = "PERSP"
    cam.data.lens = 35
    bpy.context.scene.camera = cam
    # Frame the *evaluated* rest-pose geometry: the bind-space rest mesh of the
    # retargeted body sits far from the object origin, so bound_box is useless here.
    for arm in bpy.data.objects:
        if arm.type == "ARMATURE" and arm.animation_data is not None:
            arm.animation_data.action = None
    bpy.context.view_layer.update()
    ev = target.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me_eval = ev.to_mesh()
    bbox = [ev.matrix_world @ v.co for v in me_eval.vertices]
    ev.to_mesh_clear()
    bb_min = Vector((min(v.x for v in bbox), min(v.y for v in bbox), min(v.z for v in bbox)))
    bb_max = Vector((max(v.x for v in bbox), max(v.y for v in bbox), max(v.z for v in bbox)))
    center = (bb_min + bb_max) * 0.5
    size = max(bb_max.x - bb_min.x, bb_max.y - bb_min.y, bb_max.z - bb_min.z)
    cam.location = center + Vector((size * 0.55, -size * 1.9, size * 0.18))
    cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()

    key = bpy.data.objects.new("KeyLight", bpy.data.lights.new("KeyLight", "SUN"))
    bpy.context.collection.objects.link(key)
    key.rotation_euler = (0.785, 0.0, -0.785)
    key.data.energy = 3.0
    fill = bpy.data.objects.new("FillLight", bpy.data.lights.new("FillLight", "AREA"))
    bpy.context.collection.objects.link(fill)
    fill.location = (-1.0, 1.0, 1.5)
    fill.rotation_euler = (1.2, 0.0, -2.3)
    fill.data.energy = 5.0
    rim = bpy.data.objects.new("RimLight", bpy.data.lights.new("RimLight", "AREA"))
    bpy.context.collection.objects.link(rim)
    rim.location = (0.0, 2.0, 1.0)
    rim.rotation_euler = (1.5, 0.0, 3.14)
    rim.data.energy = 2.0
    try:
        bpy.context.scene.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError:
        try:
            bpy.context.scene.render.engine = "BLENDER_EEVEE"
        except TypeError:
            bpy.context.scene.render.engine = "BLENDER_WORKBENCH"
    sc = bpy.context.scene
    sc.render.resolution_x = 512
    sc.render.resolution_y = 512
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.filepath = out_path
    try:
        sc.eevee.taa_render_samples = 64
    except Exception:
        pass
    bpy.context.view_layer.objects.active = target
    target.select_set(True)
    bpy.ops.render.render(write_still=True)
    print("Preview rendered to %s" % out_path)


def validate_report():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=GLB)
    arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    assert len(arms) == 1, "expected 1 armature, got %d" % len(arms)
    assert len(arms[0].data.bones) == 17, "bones %d" % len(arms[0].data.bones)
    body = get_body()
    assert body.data.uv_layers, "body lost its UV layer"
    skin = [m for m in body.data.materials if m and m.name.startswith("skin")]
    assert skin, "body has no skin material"
    has_tex = any(n.type == "TEX_IMAGE" and n.image is not None for n in skin[0].node_tree.nodes)
    assert has_tex, "skin material has no image texture after round-trip"
    eq = [o for o in bpy.data.objects if o.name.startswith("eq_")]
    ids = [o for o in bpy.data.objects if o.name.startswith("id_")]
    clips = sorted(a.name for a in bpy.data.actions)
    mats = set()
    for o in bpy.data.objects:
        if o.type == "MESH":
            for m in o.data.materials:
                if m:
                    mats.add(m.name.split(".")[0])
    tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
    print("REPORT: tris=%d body_polys=%d bones=%d clips=%d eq=%d id=%d mats=%s" % (
        tris, len(body.data.polygons), len(arms[0].data.bones), len(clips), len(eq), len(ids), sorted(mats)))
    print("clips: %s" % ", ".join(clips))
    for s in ("skin", "hair", "cloak", "armor", "accent", "blade", "grip", "guard", "shield"):
        assert s in mats, "missing tint slot %s" % s
    assert len(clips) == 12, "expected 12 clips, got %d" % len(clips)
    print("VALIDATION PASSED")


def main():
    print("=== T0177 refine_body_a start ===")
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=GLB)
    body = get_body()
    print("body: %s | verts %d polys %d | mats %s" % (body.name, len(body.data.vertices), len(body.data.polygons), [m.name for m in body.data.materials if m]))
    clean_waistband(body)
    unwrap(body)
    img_ao, img_curv = bake_passes(body)
    compose_texture(img_ao, img_curv)
    assign_texture()
    export_glb(GLB)
    for o in bpy.data.objects:
        if o.type == "MESH" and o is not body:
            o.hide_render = True
    set_pose_position("REST")
    setup_preview(body, PREVIEW)
    validate_report()


if __name__ == "__main__":
    main()