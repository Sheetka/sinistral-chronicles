"""
scripts/blender_postprocess.py - T0163 - headless Blender post-process pipeline.

Normalizes raw 3D models (.glb / .fbx) from assets/raw/ into game-ready
assets in assets/export/: applies scale + rotation, sets each object's origin
to its bottom-center (feet-on-ground, 1 tile = 1 unit), recalculates outward
normals, and generates LOD0 (1.0) / LOD1 (0.5) / LOD2 (0.25) decimates,
exporting one .glb per LOD per source file.

Run headless (no Blender UI):

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender_postprocess.py

Inputs & outputs:
  in:  assets/raw/*.glb, assets/raw/*.fbx   (folder created if missing)
  out: assets/export/<name>_LOD0.glb, <name>_LOD1.glb, <name>_LOD2.glb
"""

import os
import re

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "assets", "raw")
OUT_DIR = os.path.join(ROOT, "assets", "export")

LOD_RATIOS = ((0, 1.0), (1, 0.5), (2, 0.25))  # (lod index, decimate ratio)


def _clear_scene():
    """Factory-reset so repeated headless runs start from an empty file."""
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _collect_meshes():
    return [o for o in bpy.context.view_layer.objects if o.type == "MESH"]


def _import_file(path):
    ext = os.path.splitext(path)[1].lower()
    if ext == ".glb":
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=path)
    else:
        raise ValueError("unsupported input: " + path)
    return _collect_meshes()


def _select_only(obj):
    """Deselect everything and make `obj` the only selected/active object."""
    for o in list(bpy.data.objects):
        try:
            o.select_set(False)
        except Exception:
            pass
    try:
        obj.select_set(True)
    except Exception:
        pass
    bpy.context.view_layer.objects.active = obj


def _apply_transforms(obj):
    """Bake object rotation + scale into the mesh vertices."""
    _select_only(obj)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)


def _origin_bottom_center(obj):
    """Move the object origin to the bottom-center of its world-space bbox
    (the D126 'origin at feet' contract), then rest it on z = 0."""
    _select_only(obj)
    world = [obj.matrix_world @ v.co for v in obj.data.vertices]
    if not world:
        return
    xs = [v.x for v in world]
    ys = [v.y for v in world]
    zs = [v.z for v in world]
    cx = (min(xs) + max(xs)) / 2.0
    cy = (min(ys) + max(ys)) / 2.0
    zmin = min(zs)
    cursor = bpy.context.scene.cursor
    cursor.location = (cx, cy, zmin)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    obj.location.z = 0.0  # feet on the ground plane


def _recalc_normals(obj):
    """Recalculate outward-facing normals for the whole mesh."""
    _select_only(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def _decimate_copy(obj, ratio):
    """Duplicate `obj`, apply a Decimate modifier at `ratio`, return the copy."""
    copy = obj.copy()
    copy.data = obj.data.copy()
    bpy.context.collection.objects.link(copy)
    copy.name = obj.name + "_LOD"
    mod = copy.modifiers.new(name="T0163_decimate", type="DECIMATE")
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    view = bpy.context.view_layer
    for o in list(view.objects):
        try:
            o.select_set(o is copy)
        except Exception:
            pass
    view.objects.active = copy
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return copy


def _export_lod(obj, out_path):
    """Export only `obj` (the LOD mesh) to `out_path` as a GLB."""
    view = bpy.context.view_layer
    for o in list(view.objects):
        try:
            if o.type == "MESH":
                o.hide_set(o is not obj)
                o.select_set(o is obj)
        except Exception:
            pass
    view.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=out_path,
                              export_format="GLB",
                              use_selection=True,
                              export_apply=True)
    for o in list(view.objects):
        try:
            if o.type == "MESH":
                o.hide_set(o is not obj)
                o.select_set(o is obj)
        except Exception:
            pass


def process_file(path):
    """Normalize + LOD one source model; returns the exported LOD paths."""
    _clear_scene()
    meshes = _import_file(path)
    if not meshes:
        return []

    # Join multi-mesh sources (e.g. body + briefs) into one mesh so each LOD
    # export contains the complete model rather than overwriting per-mesh.
    if len(meshes) > 1:
        for o in list(bpy.context.view_layer.objects):
            try:
                o.select_set(False)
            except Exception:
                pass
        for o in meshes:
            try:
                o.select_set(True)
            except Exception:
                pass
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.join()
        meshes = [bpy.context.view_layer.objects.active]

    exported = []
    stem = re.sub(r"[^0-9A-Za-z_\-]+", "_", os.path.splitext(os.path.basename(path))[0])
    for obj in meshes:
        _apply_transforms(obj)
        _origin_bottom_center(obj)
        _recalc_normals(obj)
        for lod, ratio in LOD_RATIOS:
            if lod == 0:
                lod_obj = obj  # LOD0 = the full-resolution normalized mesh
            else:
                lod_obj = _decimate_copy(obj, ratio)
            out = os.path.join(OUT_DIR, "%s_LOD%d.glb" % (stem, lod))
            _export_lod(lod_obj, out)
            if lod != 0:
                bpy.data.objects.remove(lod_obj, do_unlink=True)
            exported.append(out)
    return exported


def main():
    os.makedirs(RAW_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    sources = sorted(
        f for f in os.listdir(RAW_DIR)
        if os.path.splitext(f)[1].lower() in (".glb", ".fbx")
    )
    if not sources:
        print("T0163: no .glb/.fbx sources in %s - nothing to do." % RAW_DIR)
        return
    for name in sources:
        out = process_file(os.path.join(RAW_DIR, name))
        print("T0163: %s -> %d LODs" % (name, len(out)))
        for p in out:
            print("        " + p)
    print("T0163: post-process pass complete - %d source(s)." % len(sources))


if __name__ == "__main__":
    main()
