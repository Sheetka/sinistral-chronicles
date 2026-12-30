r"""
scripts/blender/refine_body_a.py - T0177 (step 1: waistband cleanup re-export)

Refine assets/raw/body_a_rigged.glb in place: only faces inside the
pelvis/upper-thigh region keep the dark briefs (grip) material, so the
undershorts waistband top edge is a clean horizontal band, not a jagged
per-triangle boundary. Rig contract (17-bone CharRig, weights, id_*/eq_*,
weapons/shields, UV layout) is preserved untouched.

Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --factory-startup --background --python "C:/Users/patri/sinistral-chronicles-dev2/scripts/blender/refine_body_a.py"
"""
import os
import sys
import bpy

# Use forward-slash absolute paths
IN_GLB = "C:/Users/patri/sinistral-chronicles-dev2/assets/raw/body_a_rigged.glb"
OUT_GLB = "C:/Users/patri/sinistral-chronicles-dev2/assets/raw/body_a_rigged.glb"

BGROUP_NAMES = ("pelvis", "gluteus.L", "gluteus.R", "hip.L", "hip.R")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures,
                  bpy.data.objects, bpy.data.images):
        for item in block:
            block.remove(item)


def clean_waistband(mesh):
    """Give the grip (briefs) material only to faces whose vertices all lie in
    the pelvis/upper-thigh vertex groups; every other face keeps skin."""
    region = set()
    for vg in mesh.vertex_groups:
        if vg.name in BGROUP_NAMES:
            region.update(vg.vertices)
    grip_faces = 0
    for poly in mesh.data.polygons:
        vs = set(poly.vertices)
        if vs and vs <= region:
            poly.material_index = 1  # grip
            grip_faces += 1
        else:
            poly.material_index = 0  # skin
    return grip_faces


def main():
    print("=== T0177 refine_body_a (waistband) start ===")
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=IN_GLB)
    done = False
    for o in bpy.data.objects:
        if o.type == "MESH" and o.name == "base_hero_male":
            n = clean_waistband(o)
            print("Waistband re-seated on %s: %d grip faces" % (o.name, n))
            done = True
            break
    if not done:
        # Try fallback: any mesh with 'body' or 'hero' in name
        for o in bpy.data.objects:
            if o.type == "MESH" and ("body" in o.name.lower() or "hero" in o.name.lower() or "base" in o.name.lower()):
                n = clean_waistband(o)
                print("Waistband re-seated on fallback %s: %d grip faces" % (o.name, n))
                done = True
                break
    if not done:
        print("Available meshes:", [o.name for o in bpy.data.objects if o.type == "MESH"])
        raise SystemExit("base mesh not found")
    # Re-export preserving rig contract.
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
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
    print("Exported %s" % OUT_GLB)


if __name__ == "__main__":
    main()
