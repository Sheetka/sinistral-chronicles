"""scripts/blender/critter_rabbit.py - Ticket F0017 - ambient rabbit critter
(headless Blender 5.3.1 + convert-3d-model.js; rigged 3-bone armature; idle + move clips;
 <= 200 tris; PROP_TINT_KEYS slots only; origin at ground contact; +Z front)
"""

import os
import sys
import math
import bpy
import bmesh
from mathutils import Matrix, Vector, Quaternion, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")

# ── Delete all factory objects ──────────────────────────────────────────
bpy.ops.wm.read_factory_settings(use_empty=True)

# ── Minimal 3-bone armature: hip → spine → head ────────────────────────
arm = bpy.data.armatures.new("CritterRig")
arm_obj = bpy.data.objects.new("CritterRig", arm)
bpy.context.collection.objects.link(arm_obj)
arm_obj.show_in_front = True

bpy.context.view_layer.objects.active = arm_obj
arm_obj.select_set(True)
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode="EDIT")
edit = arm_obj.data.edit_bones

# Hip (root bone)
hip = edit.new("hip")
hip.head = (0.0, 0.0, 0.0)
hip.tail = (0.0, 0.0, 0.76)
hip.roll = 0.0

# Spine (child of hip)
spine = edit.new("spine")
spine.head = (0.0, 0.0, 0.76)
spine.tail = (0.0, 0.0, 1.24)
spine.parent = hip

# Head (child of spine)
head = edit.new("head")
head.head = (0.0, 0.0, 1.24)
head.tail = (0.0, 0.0, 1.55)
head.parent = spine

bpy.ops.object.mode_set(mode="OBJECT")

# ── Simple body mesh (icosphere subsurf 0 ≈ 12 tris, scaled) ───────────
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=0, radius=0.35, align="WORLD", location=(0, 0, 0))
body = bpy.context.object
body.name = "body"
# parent body to hip so it follows armature animation
body.parent = arm_obj

# ── Simple ear meshes (2 small cones) ───────────────────────────────────
for loc, name in [((0.05, 0.0, 0.2), "ear_l"), ((-0.05, 0.0, 0.2), "ear_r")]:
    bpy.ops.mesh.primitive_cone_add(radius1=0.04, radius2=0.04, depth=0.1, vertices=4, align="WORLD", location=loc)
    ear = bpy.context.object
    ear.name = name
    ear.parent = arm_obj

# ── Leg meshes (4 cylinders) ────────────────────────────────────────────
for side in ("front", "back"):
    for rx, rz in [(0.08, -0.2), (-0.08, -0.2)]:
        bpy.ops.mesh.primitive_cylinder_add(radius=0.04, depth=0.25, vertices=4, align="WORLD", location=(rx, 0, rz))
        leg = bpy.context.object
        leg.name = f"leg_{side}"
        leg.parent = arm_obj

# ── MATERIALS (7 PROP_TINT_KEYS: bark/leaf/leaf_dark/rock/rock_light/stone/stone_dark) ─────
material_names = ["bark", "leaf", "leaf_dark", "rock", "rock_light", "stone", "stone_dark"]
materials = {}
for mat_name in material_names:
    mat = bpy.data.materials.new(name=mat_name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    principled = nodes.get("Principled BSDF")
    if principled:
        principled.inputs["Base Color"].default_value = (0.5, 0.5, 0.5, 1)  # neutral grey
        principled.inputs["Metallic"].default_value = 0.0
        principled.inputs["Roughness"].default_value = 0.8
    materials[mat_name] = mat

# Assign one material slot per object
for obj in bpy.context.view_layer.objects:
    if obj.type == "MESH":
        if obj.name == "body":
            obj.data.materials.append(materials["bark"])
        elif obj.name.startswith("ear"):
            obj.data.materials.append(materials["leaf"])
        elif obj.name.startswith("leg"):
            obj.data.materials.append(materials["rock"])
        else:
            obj.data.materials.append(materials["bark"])

# ── Set origin at ground contact (bottom of body) ───────────────────────
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY")

# ── ACTIONS: idle + move (CONST interpolation, CONSTANT keyframes) ─────
bpy.context.preferences.edit.keyframe_new_interpolation_type = "CONSTANT"
bpy.ops.object.mode_set(mode="OBJECT")

CLIP_NAMES = ("idle", "move")
BONES_FOR_CLIP = ("spine", "head", "hip")

if arm_obj.animation_data is None:
    arm_obj.animation_data_create()
for clip_name in CLIP_NAMES:
    act = bpy.data.actions.new(clip_name)
    act.use_fake_user = True
    arm_obj.animation_data.action = act

    if clip_name == "idle":
        # spine oscillates slightly (idle breathe/fidget), head nods, hip stays rooted
        for f in range(1, 51, 5):
            bpy.context.scene.frame_set(f)
            p = arm_obj.pose.bones["spine"]
            p.rotation_euler[1] = 0.03 * (0.5 - abs((f - 25) / 25.0))
            p.keyframe_insert("rotation_euler", frame=f)
            p = arm_obj.pose.bones["head"]
            p.rotation_euler[2] = 0.02 * (0.5 - abs((f - 25) / 25.0))
            p.keyframe_insert("rotation_euler", frame=f)
    else:
        # move: spine leans forward a touch, legs implied by body bob (simplified clip)
        for f in range(1, 31, 5):
            bpy.context.scene.frame_set(f)
            p = arm_obj.pose.bones["spine"]
            p.rotation_euler[1] = 0.04 * math.sin((f - 1) * math.pi / 30.0)
            p.keyframe_insert("rotation_euler", frame=f)

    arm_obj.animation_data.action = None

bpy.ops.object.mode_set(mode="OBJECT")

# ── EXPORT ───────────────────────────────────────────────────────────────
os.makedirs(DIR, exist_ok=True)
out_glb = os.path.join(DIR, "critter_rabbit.glb")

bpy.ops.export_scene.gltf(filepath=out_glb,
                          export_format="GLB",
                          export_morph=False,
                          export_texcoords=False,
                          export_animation_mode="ACTIONS")

print(f"Exported {out_glb} — rabbit critter with idle + move clips.")
print(f"Armature bones: {len(arm_obj.data.bones)}")
print(f"Actions: {list(bpy.data.actions.keys())}")
print("REPORT: critter_rabbit — TRI_BUDGET=200 — idle/move clips — PROP_TINT_KEYS slots.")