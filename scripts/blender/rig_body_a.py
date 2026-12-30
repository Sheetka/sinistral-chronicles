r"""scripts/blender/rig_body_a.py - T0175

Rig assets/raw/base_hero_male.glb onto the 17-bone CharRig with:
  * 9 tint-slot materials (skin, hair, cloak, armor, accent, blade, grip, guard, shield)
  * 6 identity pieces (id_hood, id_helm, id_horned, id_hair_short, id_hair_long, id_circlet)
  * 6 base eq_* nodes + 54 tier nodes (eq_slot extras)
  * 9 weapon meshes + 3 shields on hand sockets

Output: assets/raw/body_a_rigged.glb (T0172 target name)
Then: node scripts/blender_postprocess.py assets/raw/body_a_rigged.glb
Validation: node scripts/convert-3d-model.js --check assets/raw/body_a_rigged.glb

Run headless from repo root:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts/blender/rig_body_a.py
"""
import os
import sys
import json
import math
import bpy
import bmesh
from mathutils import Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
RAW_DIR = os.path.join(ROOT, "assets", "raw")
OUT_GLB = os.path.join(RAW_DIR, "body_a_rigged.glb")

if HERE not in sys.path:
    sys.path.insert(0, HERE)
import char_kit as K
import bevel

FPS = 50
SLOTS = K.SLOTS
SLOT_GREY = K.SLOT_GREY
IDENTITIES = K.IDENTITIES
MALE = K.MALE
SLOT_MATS = {}
def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures,
                  bpy.data.objects, bpy.data.images):
        for item in block:
            block.remove(item)


def import_base_mesh():
    path = os.path.join(RAW_DIR, "base_hero_male.glb")
    bpy.ops.import_scene.gltf(filepath=path)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    assert len(meshes) == 1, "Expected 1 mesh, got %d" % len(meshes)
    mesh = meshes[0]
    mesh.name = "body_a"
    bpy.context.view_layer.objects.active = mesh
    return mesh


def measure_mesh(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh.data)
    bm.verts.ensure_lookup_table()
    pts = [mesh.matrix_world @ v.co for v in bm.verts]
    minv = [min(p[i] for p in pts) for i in range(3)]
    maxv = [max(p[i] for p in pts) for i in range(3)]
    height = maxv[2] - minv[2]
    head_thresh = minv[2] + 0.86 * height
    head_pts = [p for p in pts if p[2] > head_thresh]
    head_min = [min(p[i] for p in head_pts) for i in range(3)] if head_pts else None
    head_max = [max(p[i] for p in head_pts) for i in range(3)] if head_pts else None
    bm.free()
    return {"min": minv, "max": maxv, "height": height,
            "head_min": head_min, "head_max": head_max}


def scale_and_center_mesh(mesh, meas):
    target_height = 1.55
    current_height = meas["height"]
    scale = target_height / current_height
    mesh.scale = (scale, scale, scale)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bm = bmesh.new()
    bm.from_mesh(mesh.data)
    bm.verts.ensure_lookup_table()
    pts = [mesh.matrix_world @ v.co for v in bm.verts]
    minz = min(p[2] for p in pts)
    bm.free()
    dz = -minz
    mesh.location = (0, 0, dz)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)


def decimate_body(mesh, target_tris=4500):
    """Decimate the MPFB body down to the char-pair body budget (<=5000 tris)
    so the whole rigged model stays inside the report() 12,000-tri ceiling."""
    n = len(mesh.data.polygons)
    if n <= target_tris:
        return
    mod = mesh.modifiers.new("Decimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = float(target_tris) / float(n)
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.modifier_apply(modifier=mod.name)
    print("Decimated body: %d -> %d tris" % (n, len(mesh.data.polygons)))


def assign_material_slots(mesh):
    global SLOT_MATS
    # Rename the two MPFB materials in place - slot order and polygon
    # material_index stay valid, so every face keeps its assignment.
    ren = {"SkinMat_male": "skin", "BriefsMat_male": "grip"}
    for m in mesh.data.materials:
        if m.name in ren:
            m.name = ren[m.name]
    # Append the remaining tint slots (empty slots, no faces) so the GLB
    # carries all 9 material names for Units.heroTint / applyTint.
    have = set(m.name for m in mesh.data.materials)
    for slot_name in SLOTS:
        if slot_name not in have:
            m = bpy.data.materials.new(slot_name)
            g = SLOT_GREY[slot_name]
            m.diffuse_color = (g, g, g, 1.0)
            mesh.data.materials.append(m)
            have.add(slot_name)
    # Reuse these exact material datablocks for id_*/eq_*/weapon meshes so
    # the GLB carries exactly 9 material names (no hair.001 duplicates).
    SLOT_MATS = {m.name: m for m in mesh.data.materials}



def build_charrig_armature():
    arm = K.build_armature(MALE)
    arm.name = "CharRig"
    return arm

def bind_mesh_to_armature(mesh, arm):
    bpy.ops.object.select_all(action='DESELECT')
    mesh.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    bpy.context.view_layer.objects.active = mesh
    mesh.select_set(True)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.vertex_group_normalize_all()
    bpy.ops.object.vertex_group_limit_total(limit=4)



def add_identity_pieces(arm, profile):
    imat = K.identity_matrix(profile)
    mats = SLOT_MATS
    for name in IDENTITIES:
        b = K.build_identity(name)
        obj = b.to_object(mats, arm, "head", imat)
        obj.name = name


def add_equipment_nodes(arm, profile):
    idm = K.identity_matrix(profile)
    mats = SLOT_MATS
    eq_helm = K.build_eq_helm().to_object(mats, arm=arm, bone="head", world=idm)
    eq_chest = K.build_eq_chest(profile).to_object(mats, arm=arm)
    eq_legs = K.build_eq_legs(profile).to_object(mats, arm=arm)
    eq_boots = K.build_eq_boots(profile).to_object(mats, arm=arm)
    eq_hands = K.build_eq_hands(profile).to_object(mats, arm=arm)
    eq_cloak = K.build_eq_cloak(profile).to_object(mats, arm=arm)
    for obj, slot in ((eq_helm, "head"), (eq_chest, "chest"), (eq_legs, "legs"),
                      (eq_boots, "boots"), (eq_hands, "hands"), (eq_cloak, "cloak")):
        obj["eq_slot"] = slot
    tier_objs = []
    for cls in K.ARMOR_CLASSES:
        for tn in K.ARMOR_TIERS:
            tier_objs.append((K.build_eq_head_tier(cls, tn).to_object(
                mats, arm=arm, bone="head", world=idm), "head"))
            tier_objs.append((K.build_eq_chest_tier(cls, tn, profile).to_object(mats, arm=arm), "chest"))
            tier_objs.append((K.build_eq_legs_tier(cls, tn, profile).to_object(mats, arm=arm), "legs"))
            tier_objs.append((K.build_eq_boots_tier(cls, tn, profile).to_object(mats, arm=arm), "boots"))
            tier_objs.append((K.build_eq_hands_tier(cls, tn, profile).to_object(mats, arm=arm), "hands"))
            tier_objs.append((K.build_eq_cloak_tier(cls, tn, profile).to_object(mats, arm=arm), "cloak"))
    for obj, slot in tier_objs:
        obj["eq_slot"] = slot



def add_weapons_and_shields(arm, profile):
    mats = SLOT_MATS
    sword_rest, shield_rest = K.weapon_rests(profile)
    for name, builder in [
        ("weapon_sword", K.build_sword),
        ("wp_greatsword", K.build_greatsword),
        ("wp_staff", K.build_staff),
        ("wp_dagger", K.build_dagger),
        ("wp_spear", K.build_spear),
        ("wp_bow", K.build_bow),
        ("wp_warhammer", K.build_warhammer),
        ("wp_crossbow", K.build_crossbow),
        ("wp_wand", K.build_wand),
    ]:
        b = builder()
        obj = b.to_object(mats, arm, "hand_r", sword_rest)
        obj.name = name
    for name, builder in [
        ("shield_round", K.build_shield),
        ("shield_kite", K.build_shield_kite),
        ("shield_tower", K.build_shield_tower),
    ]:
        b = builder()
        obj = b.to_object(mats, arm, "hand_l", shield_rest)
        obj.name = name

def export_gltf(path):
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


def validate_report():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=OUT_GLB)
    arm = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    assert len(arm) == 1, "Expected 1 armature, got %d" % len(arm)
    arm = arm[0]
    assert arm.data.name == "CharRig", "Armature name %s" % arm.data.name
    bone_names = [b.name for b in arm.data.bones]
    expected = ["root", "hip", "spine", "chest", "head",
                "upperarm_l", "lowerarm_l", "hand_l",
                "upperarm_r", "lowerarm_r", "hand_r",
                "thigh_l", "shin_l", "foot_l",
                "thigh_r", "shin_r", "foot_r"]
    assert bone_names == expected, "Bones mismatch"
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    skinned = [m for m in meshes if any(mod.type == "ARMATURE" for mod in m.modifiers)]
    assert len(skinned) >= 1, "No skinned mesh found"
    body = skinned[0]
    vg_names = [vg.name for vg in body.vertex_groups]
    for bn in expected:
        assert bn in vg_names, "Missing vertex group for bone %s" % bn
    all_mats = set()
    for o in meshes:
        for m in o.data.materials:
            all_mats.add(m.name)
    for s in SLOTS:
        assert s in all_mats, "Missing material slot %s" % s
    id_objs = [o for o in bpy.data.objects if o.name in IDENTITIES]
    assert len(id_objs) == 6, "Expected 6 identity pieces, got %d" % len(id_objs)
    eq_objs = [o for o in bpy.data.objects if o.name.startswith("eq_")]
    assert len(eq_objs) >= 6, "Expected at least 6 eq nodes, got %d" % len(eq_objs)
    for eq in eq_objs:
        assert "eq_slot" in eq, "eq node %s missing eq_slot extra" % eq.name
    total_tris = sum(len(m.data.polygons) for m in meshes)
    body_tris = len(body.data.polygons)
    print("REPORT: body_tris=%d, total_tris=%d, bones=%d, mats=%d, id=%d, eq=%d" % (
        body_tris, total_tris, len(bone_names), len(all_mats),
        len(id_objs), len(eq_objs)))
    print("VALIDATION PASSED")


def main():
    print("=== T0175 rig_body_a start ===")
    clear_scene()
    mesh = import_base_mesh()
    print("Imported: %s" % mesh.name)
    meas = measure_mesh(mesh)
    print("Raw mesh: height=%.3f" % meas["height"])
    scale_and_center_mesh(mesh, meas)
    meas2 = measure_mesh(mesh)
    print("Scaled: height=%.3f" % meas2["height"])
    decimate_body(mesh)
    assign_material_slots(mesh)
    print("Material slots: %s" % [m.name for m in mesh.data.materials])
    arm = build_charrig_armature()
    print("Armature: %s, bones=%d" % (arm.name, len(arm.data.bones)))
    bind_mesh_to_armature(mesh, arm)
    print("Bound with automatic weights")
    bevel.soften(mesh, width=0)
    print("Bevel softened")
    add_identity_pieces(arm, MALE)
    print("Added %d identity pieces" % len(IDENTITIES))
    add_equipment_nodes(arm, MALE)
    print("Added equipment nodes")
    add_weapons_and_shields(arm, MALE)
    print("Added weapons and shields")
    export_gltf(OUT_GLB)
    print("Exported to %s" % OUT_GLB)
    validate_report()


if __name__ == "__main__":
    main()

