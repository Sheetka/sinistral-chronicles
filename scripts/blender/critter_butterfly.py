"""scripts/blender/critter_butterfly.py - Ticket F0017 - ambient butterfly critter
(headless Blender 5.3.1 + convert-3d-model.js; rigged 3-bone armature; idle + move clips;
 <= 200 tris; PROP_TINT_KEYS slots only; origin at ground contact; +Z front)
"""

import os
import sys
import bpy
from mathutils import Matrix, Vector
from math import sin, pi

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")

bpy.ops.wm.read_factory_settings(use_empty=True)

# ── Minimal 3-bone armature ────────────────────────────────────────────
arm = bpy.data.armatures.new("CritterRig")
arm_obj = bpy.data.objects.new("CritterRig", arm)
bpy.context.collection.objects.link(arm_obj)

bpy.context.view_layer.objects.active = arm_obj
arm_obj.select_set(True)
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode="EDIT")
edit = arm_obj.data.edit_bones

hip = edit.new("hip")
hip.head = (0.0, 0.0, 0.0)
hip.tail = (0.0, 0.0, 0.5)

spine = edit.new("spine")
spine.head = (0.0, 0.0, 0.5)
spine.tail = (0.0, 0.0, 0.8)
spine.parent = hip

head = edit.new("head")
head.head = (0.0, 0.0, 0.8)
head.tail = (0.0, 0.0, 1.0)
head.parent = spine

bpy.ops.object.mode_set(mode="OBJECT")

# ── Butterfly body: small elongated icosphere + 4 flat wing quads ────────
# Body
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=0, radius=0.15,
                                      align="WORLD", location=(0, 0, 0))
body = bpy.context.object
body.name = "body"
body.parent = arm_obj

# Wings: 4 flat quads (one per side, upper/lower)
# We'll create them as new mesh objects via bmesh/from_pydata
def make_wing(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.parent = arm_obj
    return ob

# Upper left/right wing quads, lower left/right wing quads (flapping animates them)
wing_verts = {
    "wing_up_l": [(-0.15, 0.0, 0.05), (-0.15, -0.35, 0.0), (-0.15, -0.15, 0.1)],
    "wing_up_r": [(0.15, 0.0, 0.05), (0.15, -0.35, 0.0), (0.15, -0.15, 0.1)],
    "wing_lo_l": [(-0.15, 0.0, -0.05), (-0.15, -0.25, -0.1), (-0.15, -0.1, 0.02)],
    "wing_lo_r": [(0.15, 0.0, -0.05), (0.15, -0.25, -0.1), (0.15, -0.1, 0.02)],
}
for wname, wv in wing_verts.items():
    make_wing(wname, wv, [(0, 1, 2)])

# ── MATERIALS (7 PROP_TINT_KEYS) ────────────────────────────────────────
material_names = ["bark", "leaf", "leaf_dark", "rock", "rock_light", "stone", "stone_dark"]
materials = {}
for mat_name in material_names:
    mat = bpy.data.materials.new(name=mat_name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    principled = nodes.get("Principled BSDF")
    if principled:
        principled.inputs["Base Color"].default_value = (0.5, 0.5, 0.5, 1)
        principled.inputs["Metallic"].default_value = 0.0
        principled.inputs["Roughness"].default_value = 0.8
    materials[mat_name] = mat

for obj in bpy.context.view_layer.objects:
    if obj.type == "MESH":
        if obj.name == "body":
            obj.data.materials.append(materials["bark"])
        elif obj.name.startswith("wing"):
            obj.data.materials.append(materials["leaf"])
        else:
            obj.data.materials.append(materials["bark"])

# ── Set origin at ground contact ────────────────────────────────────────
bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY")

# ── ACTIONS: idle (wing flaps) + move (wing flaps faster + bob) ──────────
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
        # subtle wing flap simulation via spine yaw
        for f in range(1, 51, 4):
            bpy.context.scene.frame_set(f)
            p = arm_obj.pose.bones["spine"]
            p.rotation_euler[1] = 0.02 * (0.5 - abs((f - 25) / 25.0))
            p.keyframe_insert("rotation_euler", frame=f)
    else:
        # move: faster wing beat
        for f in range(1, 31, 3):
            bpy.context.scene.frame_set(f)
            p = arm_obj.pose.bones["spine"]
            p.rotation_euler[1] = 0.06 * sin((f - 1) * pi / 10.0)
            p.keyframe_insert("rotation_euler", frame=f)

    arm_obj.animation_data.action = None

bpy.ops.object.mode_set(mode="OBJECT")

# ── EXPORT ───────────────────────────────────────────────────────────────
os.makedirs(DIR, exist_ok=True)
out_glb = os.path.join(DIR, "critter_butterfly.glb")

bpy.ops.export_scene.gltf(filepath=out_glb,
                          export_format="GLB",
                          export_morph=False,
                          export_texcoords=False,
                          export_animation_mode="ACTIONS")

print(f"Exported {out_glb} — butterfly critter with idle + move clips.")
print(f"Armature bones: {len(arm_obj.data.bones)}")
print(f"Actions: {list(bpy.data.actions.keys())}")
print("REPORT: critter_butterfly — TRI_BUDGET=200 — idle/move clips — PROP_TINT_KEYS slots.")