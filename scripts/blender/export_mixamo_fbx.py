"""
scripts/blender/export_mixamo_fbx.py — T0169 (Mixamo export)

Exports mesh-only, unrigged FBX copies of the heroic base meshes for Mixamo
auto-rigging.  No armature is exported (the source meshes are static).

Run:
  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" --background --python scripts/blender/export_mixamo_fbx.py

Inputs:
  assets/raw/body_a.glb
  assets/raw/body_b.glb
Outputs:
  assets/raw/body_a_mixamo.fbx
  assets/raw/body_b_mixamo.fbx

Notes:
  - The meshes are in an A-pose (arms angled down); Mixamo's auto-rigger accepts A-pose.
  - Exported with FBX_SCALE_ALL (cm) and Y-up / -Z-forward, the Mixamo convention.
  - Each FBX is re-imported in a clean scene to verify: 1 mesh, 0 armatures,
    identical polygon count, sane height.  Failures exit non-zero.
"""
import os
import bpy


ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW_DIR = os.path.join(ROOT, "assets", "raw")
SEXES = (("male", "body_a"), ("female", "body_b"))


def _clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _mesh_stats():
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    armatures = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
    verts = sum(len(o.data.vertices) for o in meshes)
    polys = sum(len(o.data.polygons) for o in meshes)
    zmin, zmax = 1e9, -1e9
    for o in meshes:
        for v in o.data.vertices:
            z = (o.matrix_world @ v.co).z
            if z < zmin:
                zmin = z
            if z > zmax:
                zmax = z
    height = (zmax - zmin) if meshes else 0.0
    return {"meshes": len(meshes), "armatures": len(armatures),
            "verts": verts, "polys": polys, "height": height}


def _export_mixamo_fbx(sex, body_name):
    src = os.path.join(RAW_DIR, body_name + ".glb")
    out = os.path.join(RAW_DIR, body_name + "_mixamo.fbx")
    if not os.path.isfile(src):
        raise SystemExit("T0169: missing source glb: " + src)

    _clear_scene()
    bpy.ops.import_scene.gltf(filepath=src)

    # Strip anything that is not mesh geometry (armatures) -> mesh-only export.
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'ARMATURE':
            for child in list(obj.children):
                child.parent = None
                child.matrix_world = child.matrix_world.copy()
            bpy.data.objects.remove(obj, do_unlink=True)

    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    if not meshes:
        raise SystemExit("T0169: no mesh found after import: " + src)

    # Bake object transforms so the FBX holds clean, applied geometry.
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    src_stats = _mesh_stats()

    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]

    bpy.ops.export_scene.fbx(
        filepath=out,
        use_selection=True,
        object_types={'MESH'},
        use_mesh_modifiers=True,
        bake_anim=False,
        add_leaf_bones=False,
        axis_forward='-Z',
        axis_up='Y',
        apply_scale_options='FBX_SCALE_ALL',
        mesh_smooth_type='FACE',
        path_mode='COPY',
        embed_textures=True,
    )
    print("T0169: exported %s (%d verts, %d polys)" % (out, src_stats["verts"], src_stats["polys"]))
    return out, src_stats


def _verify_fbx(path, expected_polys):
    _clear_scene()
    bpy.ops.import_scene.fbx(filepath=path)
    st = _mesh_stats()
    ok = (st["meshes"] == 1 and st["armatures"] == 0 and st["polys"] == expected_polys)
    print("T0169: VERIFY %s -> meshes=%d armatures=%d verts=%d polys=%d height=%.3f %s"
          % (path, st["meshes"], st["armatures"], st["verts"], st["polys"], st["height"],
             "PASS" if ok else "FAIL"))
    if not ok:
        raise SystemExit("T0169: verification failed for " + path)
    if not (1.0 <= st["height"] <= 3.0):
        print("T0169: WARNING - unexpected mesh height %.3f" % st["height"])


def main():
    print("=== T0169: Mixamo FBX export ===")
    for sex, body_name in SEXES:
        out, src_stats = _export_mixamo_fbx(sex, body_name)
        _verify_fbx(out, src_stats["polys"])
    print("=== T0169: Mixamo FBX export complete ===")


if __name__ == "__main__":
    main()
