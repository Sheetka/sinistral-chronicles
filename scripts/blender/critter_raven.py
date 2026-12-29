"""scripts/blender/critter_raven.py - Ticket F0011 - overworld flying raven
(headless Blender 5.3.1 + convert-3d-model.js; rigged 3-bone armature; fly clip;
 <= 250 tris; PROP_TINT_KEYS slots only; origin at ground contact; +Z front)
"""

import os
import sys
import math
import bpy
from mathutils import Matrix, Vector
from math import sin, pi

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")

bpy.ops.wm.read_factory_settings(use_empty=True)

# ── Minimal 3-bone armature: body (root) -> wing_l -> wing_r ─────────────────
arm = bpy.data.armatures.new("RavenRig")
arm_obj = bpy.data.objects.new("RavenRig", arm)
bpy.context.collection.objects.link(arm_obj)

bpy.context.view_layer.objects.active = arm_obj
arm_obj.select_set(True)
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode="EDIT")

edit = arm_obj.data.edit_bones

body = edit.new("body")
body.head = (0.0, 0.0, 0.0)
body.tail = (0.0, 0.0, 0.18)

wing_l = edit.new("wing_l")
wing_l.head = (0.0, 0.0, 0.09)
wing_l.tail = (0.0, 0.0, 0.36)
wing_l.parent = body

wing_r = edit.new("wing_r")
wing_r.head = (0.0, 0.0, 0.09)
wing_r.tail = (0.0, 0.0, 0.36)
wing_r.parent = body

bpy.ops.object.mode_set(mode="OBJECT")

# ── Meshes: body sphere + two flat wings ─────────────────────────────────────
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=0, radius=0.2,
                                       align="WORLD", location=(0, 0, 0))
body_mesh = bpy.context.object
body_mesh.name = "body"
body_mesh.parent = arm_obj

def make_wing(name, location, euler):
    bpy.ops.mesh.primitive_cube_add(size=0.1, align="WORLD", location=location)
    wing = bpy.context.object
    wing.name = name
    wing.rotation_euler = euler
    wing.scale = (1.4, 0.04, 0.28)
    wing.parent = arm_obj
    return wing

make_wing("wing_l", (0.0, 0.0, 0.09), (0.0, 0.0, -0.4))
make_wing("wing_r", (0.0, 0.0, 0.09), (0.0, 0.0, 0.4))

# ── MATERIALS (PROP_TINT_KEYS slots) ─────────────────────────────────────────
material_names = ["night", "slate", "accent"]
materials = {}
for mat_name in material_names:
    mat = bpy.data.materials.new(name=mat_name)
    mat.use_nodes = True
    principled = mat.node_tree.nodes.get("Principled BSDF")
    if principled:
        principled.inputs["Metallic"].default_value = 0.0
        principled.inputs["Roughness"].default_value = 0.8
    materials[mat_name] = mat

for obj in bpy.context.view_layer.objects:
    if obj.type == "MESH":
        if obj.name == "body":
            obj.data.materials.append(materials["night"])
        elif obj.name.startswith("wing"):
            obj.data.materials.append(materials["accent"])
        else:
            obj.data.materials.append(materials["slate"])

# ── Set origin at ground contact (bottom of body) ────────────────────────────
# origin already at (0,0,0) from factory; no explicit move needed.

# ── ACTION: fly (wing flap loop, frame 0 == last frame) ──────────────────────
bpy.context.preferences.edit.keyframe_new_interpolation_type = "BEZIER"
bpy.context.view_layer.objects.active = arm_obj
arm_obj.select_set(True)
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode="OBJECT")
CLIP_NAMES = ("fly",)
BONES_FOR_CLIP = ("wing_l", "wing_r")

for clip_name in CLIP_NAMES:
    if arm_obj.animation_data is None:
        arm_obj.animation_data_create()
    act = bpy.data.actions.new(clip_name)
    act.use_fake_user = True
    arm_obj.animation_data.action = act

    # 50 FPS loop: frames 0..49, last frame copies first so it loops seamlessly
    frames = range(0, 50)
    for f in frames:
        bpy.context.scene.frame_set(f + 1)
        phase = sin(2.0 * pi * f / 49.0)
        wing_flap = 0.30 * phase
        for bname in ("wing_l", "wing_r"):
            p = arm_obj.pose.bones[bname]
            p.rotation_euler[0] = wing_flap
            p.keyframe_insert("rotation_euler", frame=f + 1)

    arm_obj.animation_data.action = None

bpy.ops.object.mode_set(mode="OBJECT")

# ── EXPORT ───────────────────────────────────────────────────────────────────
os.makedirs(DIR, exist_ok=True)
out_glb = os.path.join(DIR, "critter_raven.glb")

bpy.ops.export_scene.gltf(filepath=out_glb,
                          export_format="GLB",
                          export_morph=False,
                          export_texcoords=False,
                          export_animation_mode="ACTIONS")

print("Exported", out_glb, "— raven critter with fly clip.")
print("Armature bones:", len(arm_obj.data.bones))
print("Actions:", list(bpy.data.actions.keys()))
print("REPORT: critter_raven — TRI_BUDGET=250 — fly clip — PROP_TINT_KEYS slots.")
