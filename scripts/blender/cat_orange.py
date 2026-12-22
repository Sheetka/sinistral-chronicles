"""
scripts/blender/cat_orange.py - Ticket 25 - the orange cat companion
(mon_cat_orange). Scripted modelling only (D140 pattern, follows hero_rig.py):

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/cat_orange.py

then embed for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/cat_orange.glb

What it builds:
  * armature `CatRig` - 11 bones, rest pose on all fours, origin at the
    ground between the paws, 1 tile = 1 unit (sockets: head - spine - tail -
    hip)
  * `CatBody` - ONE skinned mesh, chunky flat-shaded parts, rigid weights
    (every vertex weight 1.0 on exactly one bone -> the toy look, D126)
  * named materials = tint slots (fur, muzzle, nose, eyes, collar) - the game
    replaces every material by name, so the GLB only carries the NAME
  * 6 clips: idle - walk - run - sit - groom - sleep. Key poses only,
    CONSTANT interpolation -> glTF STEP samplers.

Blender axes: X = the cat's LEFT, -Y = the cat's FRONT, +Z = up.
"""

import math
import os

import bpy
import bmesh
from mathutils import Euler, Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(DIR, "cat_orange.glb")

FPS = 50
X = (1.0, 0.0, 0.0)
Y = (0.0, 1.0, 0.0)
Z = (0.0, 0.0, 1.0)

SLOTS = ("fur", "muzzle", "nose", "eyes", "collar")
SLOT_GREY = {"fur": 0.74, "muzzle": 0.86, "nose": 0.44, "eyes": 0.24, "collar": 0.56}


def box(x0, x1, y0, y1, z0, z1):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def taper(cx, cy, z0, z1, bot, top, dx0=0.0, dx1=0.0, dy0=0.0, dy1=0.0):
    bx, by = bot
    tx, ty = top
    cx0, cy0 = cx + dx0, cy + dy0
    cx1, cy1 = cx + dx1, cy + dy1
    v = [(cx0 - bx, cy0 - by, z0), (cx0 + bx, cy0 - by, z0),
         (cx0 + bx, cy0 + by, z0), (cx0 - bx, cy0 + by, z0),
         (cx1 - tx, cy1 - ty, z1), (cx1 + tx, cy1 - ty, z1),
         (cx1 + tx, cy1 + ty, z1), (cx1 - tx, cy1 + ty, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def prism(r0, r1, z0, z1, sides, cx=0.0, cy=0.0):
    v = []
    for i in range(sides):
        a = 2.0 * math.pi * i / sides
        v.append((cx + r0 * math.cos(a), cy + r0 * math.sin(a), z0))
    f = [tuple(reversed(range(sides)))]
    if r1 <= 0.0:
        v.append((cx, cy, z1))
        apex = len(v) - 1
        for i in range(sides):
            f.append((i, (i + 1) % sides, apex))
        return v, f
    for i in range(sides):
        a = 2.0 * math.pi * i / sides
        v.append((cx + r1 * math.cos(a), cy + r1 * math.sin(a), z1))
    f.append(tuple(range(sides, 2 * sides)))
    for i in range(sides):
        j = (i + 1) % sides
        f.append((i, j, sides + j, sides + i))
    return v, f


def ball(r, subdiv=1):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    bm.verts.index_update()
    v = [tuple(p.co) for p in bm.verts]
    f = [tuple(p.index for p in fc.verts) for fc in bm.faces]
    bm.free()
    return v, f


class Builder(object):
    def __init__(self, name):
        self.name = name
        self.verts = []
        self.faces = []
        self.face_mat = []
        self.vert_group = []

    def add(self, part, material, group=None, matrix=None):
        verts, faces = part
        base = len(self.verts)
        for p in verts:
            q = Vector(p)
            if matrix is not None:
                q = matrix @ q
            self.verts.append((q.x, q.y, q.z))
            self.vert_group.append(group)
        for fc in faces:
            self.faces.append(tuple(base + i for i in fc))
            self.face_mat.append(material)
        return self

    def to_object(self, mats, arm=None, bone=None, world=None):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts, [], self.faces)
        me.update()
        used = []
        for m in self.face_mat:
            if m not in used:
                used.append(m)
        for m in used:
            me.materials.append(mats[m])
        for poly, m in zip(me.polygons, self.face_mat):
            poly.material_index = used.index(m)
            poly.use_smooth = False
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        obj = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(obj)
        if arm is None:
            return obj
        if bone is None:
            obj.parent = arm
            mod = obj.modifiers.new("Armature", "ARMATURE")
            mod.object = arm
            for gname in dict.fromkeys(self.vert_group):
                vg = obj.vertex_groups.new(name=gname)
                vg.add([i for i, g in enumerate(self.vert_group) if g == gname],
                       1.0, "REPLACE")
            return obj
        obj.parent = arm
        obj.parent_type = "BONE"
        obj.parent_bone = bone
        bpy.context.view_layer.update()
        obj.matrix_world = world if world is not None else Matrix.Identity(4)
        bpy.context.view_layer.update()
        return obj


# --- the armature (11 bones: sockets head - spine - tail - hip) --------------
BONES = [
    # name,     head,                    tail,                    parent,  connect
    ("root",   (0.00, 0.00, 0.00),  (0.00, 0.00, 0.10),  None,    False),
    ("hip",    (0.00, 0.00, 0.10),  (0.00, 0.00, 0.22),  "root",  False),
    ("spine",  (0.00, 0.00, 0.22),  (0.00, -0.20, 0.34), "hip",   True),
    ("chest",  (0.00, -0.20, 0.34), (0.00, -0.30, 0.44), "spine", True),
    ("neck",   (0.00, -0.30, 0.44), (0.00, -0.38, 0.52), "chest", True),
    ("head",   (0.00, -0.38, 0.52), (0.00, -0.48, 0.60), "neck",  True),
    ("tail",   (0.00, 0.00, 0.22),  (0.00, 0.28, 0.46),  "hip",   False),
    ("leg_fl", (-0.16, -0.125, 0.30), (-0.18, -0.18, 0.00), "chest", False),
    ("leg_fr", (0.16, -0.125, 0.30),  (0.18, -0.18, 0.00),  "chest", False),
    ("leg_bl", (-0.11, 0.14, 0.14),   (-0.12, 0.20, 0.00),  "hip",   False),
    ("leg_br", (0.11, 0.14, 0.14),    (0.12, 0.20, 0.00),   "hip",   False),
]


def build_armature():
    ad = bpy.data.armatures.new("CatRig")
    arm = bpy.data.objects.new("CatRig", ad)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, head, tail, parent, connect in BONES:
        eb = ad.edit_bones.new(name)
        eb.head = head
        eb.tail = tail
        if parent:
            eb.parent = ad.edit_bones[parent]
            eb.use_connect = connect
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
    return arm


def build_materials():
    mats = {}
    for name in SLOTS:
        m = bpy.data.materials.new(name)
        g = SLOT_GREY[name]
        m.diffuse_color = (g, g, g, 1.0)
        mats[name] = m
    return mats




# --- CatBody: one skinned mesh, rigid weights --------------------------------
def build_body():
    """The orange cat companion. Materials: fur (body), muzzle (snout),
    nose, eyes, collar. Every part overlaps its neighbour a little so a bent
    joint shows no gap (rigid weights, D126)."""
    b = Builder("CatBody")
    # torso: rear hips -> chest, overlapping along the spine
    b.add(taper(0.0, 0.02, 0.10, 0.24, (0.13, 0.11), (0.12, 0.10)), "fur", "hip")
    b.add(taper(0.0, -0.02, 0.22, 0.36, (0.12, 0.10), (0.12, 0.10)), "fur", "spine")
    b.add(taper(0.0, -0.22, 0.34, 0.44, (0.12, 0.10), (0.10, 0.09)), "fur", "chest")
    # collar ring on the chest
    b.add(taper(0.0, -0.33, 0.43, 0.47, (0.11, 0.09), (0.10, 0.08)), "collar", "chest")
    # neck
    b.add(taper(0.0, -0.35, 0.45, 0.54, (0.075, 0.07), (0.065, 0.06)), "fur", "neck")
    # head: faceted ball + muzzle box + nose cone + ears + eyes
    b.add(ball(0.085, 1), "fur", "head",
          Matrix.Translation((0.0, -0.43, 0.58)) @ Matrix.Diagonal((0.95, 0.90, 1.0, 1.0)))
    b.add(box(-0.045, 0.045, -0.505, -0.44, 0.53, 0.60), "muzzle", "head")
    b.add(prism(0.016, 0.0, 0.545, 0.575, 6, 0.0, -0.49), "nose", "head")
    for sx in (-0.032, 0.032):
        b.add(box(sx - 0.012, sx + 0.012, -0.468, -0.44, 0.60, 0.625), "eyes", "head")
    for sx in (-0.05, 0.05):
        b.add(prism(0.028, 0.0, 0.63, 0.71, 4, sx, -0.40), "fur", "head")
    # front legs (one bone each, whole leg rigid)
    for side, s in (("fl", -1.0), ("fr", 1.0)):
        b.add(taper(s * 0.16, -0.14, 0.30, 0.12, (0.045, 0.04), (0.065, 0.055)), "fur", "leg_" + side)
        b.add(box(s * 0.18 - 0.04, s * 0.18 + 0.04, -0.23, -0.12, 0.00, 0.06),
              "muzzle", "leg_" + side)
    # hind legs
    for side, s in (("bl", -1.0), ("br", 1.0)):
        b.add(taper(s * 0.11, 0.15, 0.16, 0.04, (0.055, 0.05), (0.045, 0.042)), "fur", "leg_" + side)
        b.add(box(s * 0.12 - 0.04, s * 0.12 + 0.04, 0.13, 0.25, 0.00, 0.055),
              "muzzle", "leg_" + side)
    # tail: two overlapping segments on ONE tail bone (sweeps as a unit)
    b.add(taper(0.0, 0.06, 0.22, 0.36, (0.045, 0.035), (0.038, 0.03)), "fur", "tail")
    b.add(taper(0.0, 0.20, 0.34, 0.50, (0.038, 0.03), (0.020, 0.018)), "fur", "tail")
    return b



# --- the 6 clips: key poses only (STEP interpolation) ------------------------
# Frames at FPS 50: idle 2.00 s loop, walk 0.80 s loop, run 0.50 s loop,
# sit 2.50 s loop, groom 2.20 s loop, sleep 3.00 s loop.
_WALK_A = {
    "spine": [(X, 3)], "neck": [(X, -2)], "head": [(X, -1)],
    "leg_fl": [(X, -24)], "leg_fr": [(X, 18)],
    "leg_bl": [(X, 20)], "leg_br": [(X, -20)],
    "tail": [(X, -5)],
    "root": ([], (0.0, 0.0, -0.008)),
}
_WALK_B = {
    "spine": [(X, -2)], "neck": [(X, 1)], "head": [(X, 0.5)],
    "leg_fl": [(X, 12)], "leg_fr": [(X, -20)],
    "leg_bl": [(X, -16)], "leg_br": [(X, 18)],
    "tail": [(X, 4)],
    "root": ([], (0.0, 0.0, 0.010)),
}
_RUN_A = {
    "spine": [(X, 8)], "neck": [(X, -5)], "head": [(X, -3)],
    "leg_fl": [(X, -42)], "leg_fr": [(X, 30)],
    "leg_bl": [(X, 36)], "leg_br": [(X, -34)],
    "tail": [(X, -8)],
    "root": ([], (0.0, 0.0, -0.015)),
}
_RUN_B = {
    "spine": [(X, -4)], "neck": [(X, 3)], "head": [(X, 2)],
    "leg_fl": [(X, 20)], "leg_fr": [(X, -36)],
    "leg_bl": [(X, -28)], "leg_br": [(X, 32)],
    "tail": [(X, 6)],
    "root": ([], (0.0, 0.0, 0.018)),
}
_SIT = {
    "hip": [(X, 18)], "spine": [(X, -12)], "chest": [(X, -6)],
    "neck": [(X, 6)], "head": [(X, 3)],
    "leg_bl": [(X, -48)], "leg_br": [(X, -48)],
    "leg_fl": [(X, -10)], "leg_fr": [(X, -10)],
    "tail": [(Z, 14)],
    "root": ([], (0.0, 0.03, -0.02)),
}
_SLEEP = {
    "hip": [(X, 14)], "spine": [(X, -14)], "neck": [(X, 14)], "head": [(X, 30)],
    "leg_bl": [(X, -52)], "leg_br": [(X, -52)],
    "leg_fl": [(X, -14)], "leg_fr": [(X, -14)],
    "tail": [(Z, 16), (X, 8)],
    "root": ([], (0.0, 0.05, -0.025)),
}
CLIPS = {
    "idle": [
        (0, {"spine": [(X, 1.5)], "neck": [(X, -1.5)], "head": [(X, -0.5)],
             "tail": [(Z, 8)]}),
        (25, {"spine": [(X, -1)], "neck": [(X, 1)], "head": [(X, 1)],
              "tail": [(Z, -6)]}),
        (50, {"spine": [(X, 1.5)], "neck": [(X, -1)], "head": [(X, -1)],
              "tail": [(Z, 7)]}),
        (75, {"spine": [(X, -1.5)], "neck": [(X, 1.5)], "head": [(X, 0.5)],
              "tail": [(Z, -8)]}),
        (100, {"spine": [(X, 1.5)], "neck": [(X, -1.5)], "head": [(X, -0.5)],
               "tail": [(Z, 8)]}),
    ],
    "walk": [
        (0, _WALK_A), (8, _WALK_B), (16, _WALK_A), (24, _WALK_B), (40, _WALK_A),
    ],
    "run": [
        (0, _RUN_A), (5, _RUN_B), (10, _RUN_A), (15, _RUN_B), (25, _RUN_A),
    ],
    "sit": [
        (0, {}),
        (30, _SIT),
        (60, {"hip": [(X, 16)], "spine": [(X, -9)], "neck": [(X, 4)], "head": [(X, 2)],
              "leg_bl": [(X, -46)], "leg_br": [(X, -46)],
              "leg_fl": [(X, -10)], "leg_fr": [(X, -10)],
              "tail": [(Z, 10)], "root": ([], (0.0, 0.028, -0.018))}),
        (90, _SIT),
        (125, {}),
    ],
    "groom": [
        (0, _SIT),
        (20, {"hip": [(X, 18)], "spine": [(X, -10)], "chest": [(X, -8)],
              "neck": [(X, 18)], "head": [(X, 34), (Y, 10)],
              "leg_bl": [(X, -48)], "leg_br": [(X, -48)],
              "leg_fl": [(X, -38)], "leg_fr": [(X, -10)],
              "tail": [(Z, 12)], "root": ([], (0.0, 0.03, -0.02))}),
        (40, {"hip": [(X, 18)], "spine": [(X, -9)], "chest": [(X, -7)],
              "neck": [(X, 20)], "head": [(X, 38), (Y, -8)],
              "leg_bl": [(X, -48)], "leg_br": [(X, -48)],
              "leg_fl": [(X, -44)], "leg_fr": [(X, -10)],
              "tail": [(Z, 14)], "root": ([], (0.0, 0.03, -0.02))}),
        (55, {"hip": [(X, 18)], "spine": [(X, -11)], "chest": [(X, -8)],
              "neck": [(X, 16)], "head": [(X, 30), (Y, 6)],
              "leg_bl": [(X, -48)], "leg_br": [(X, -48)],
              "leg_fl": [(X, -36)], "leg_fr": [(X, -10)],
              "tail": [(Z, 12)], "root": ([], (0.0, 0.03, -0.02))}),
        (110, _SIT),
    ],
    "sleep": [
        (0, {}),
        (40, _SLEEP),
        (75, {"hip": [(X, 13)], "spine": [(X, -12)], "neck": [(X, 12)], "head": [(X, 26)],
              "leg_bl": [(X, -50)], "leg_br": [(X, -50)],
              "leg_fl": [(X, -13)], "leg_fr": [(X, -13)],
              "tail": [(Z, 14), (X, 7)], "root": ([], (0.0, 0.045, -0.022))}),
        (110, _SLEEP),
        (150, {}),
    ],
}
CLIP_NAMES = ("idle", "walk", "run", "sit", "groom", "sleep")


def split(v):
    """A bone entry: [rots] or ([rots], loc)."""
    return v if isinstance(v, tuple) else (v, None)


def set_constant(act):
    """STEP samplers. Blender 5.x slotted actions hide the fcurves behind
    act.layers[0].strips[0].channelbag(slot) - act.fcurves is gone."""
    try:
        curves = act.layers[0].strips[0].channelbag(act.slots[0]).fcurves
    except Exception:
        curves = act.fcurves
    for fc in curves:
        for kp in fc.keyframe_points:
            kp.interpolation = "CONSTANT"


def apply_pose(arm, pose):
    for pb in arm.pose.bones:
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
        pb.location = Vector((0.0, 0.0, 0.0))
    for name, entry in pose.items():
        rots, loc = split(entry)
        pb = arm.pose.bones[name]
        inv = pb.bone.matrix_local.to_3x3().inverted()
        q = Quaternion((1.0, 0.0, 0.0, 0.0))
        for axis, deg in rots:
            q = Quaternion(inv @ Vector(axis), math.radians(deg)) @ q
        pb.rotation_quaternion = q
        if loc:
            pb.location = inv @ Vector(loc)


def build_actions(arm):
    arm.animation_data_create()
    for clip in CLIP_NAMES:
        keys = CLIPS[clip]
        rot_bones, move_bones = [], []
        for _frame, pose in keys:
            for name, entry in pose.items():
                rots, loc = split(entry)
                if rots and name not in rot_bones:
                    rot_bones.append(name)
                if loc and name not in move_bones:
                    move_bones.append(name)
        act = bpy.data.actions.new(clip)
        act.use_fake_user = True
        arm.animation_data.action = act
        for frame, pose in keys:
            apply_pose(arm, pose)
            for name in rot_bones:
                arm.pose.bones[name].keyframe_insert("rotation_quaternion", frame=frame)
            for name in move_bones:
                arm.pose.bones[name].keyframe_insert("location", frame=frame)
        set_constant(act)
        print("  clip %-6s %d keys  rot %d  loc %d" %
              (clip, len(keys), len(rot_bones), len(move_bones)))
    arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
        pb.location = Vector((0.0, 0.0, 0.0))

# --- main --------------------------------------------------------------------
PREVIEW_TINTS = {
    "fur": (0.95, 0.55, 0.18), "muzzle": (0.98, 0.88, 0.72),
    "nose": (0.70, 0.30, 0.35), "eyes": (0.90, 0.80, 0.20), "collar": (0.20, 0.30, 0.60),
}


def preview(arm):
    """Style-sheet aid (D89/E35): Cycles stills of the rig in a few clip poses.
    Opt-in only - set CAT_ORANGE_PREVIEW=1; the normal build never runs it."""
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = 16
    scn.cycles.use_denoising = False
    scn.render.resolution_x = 300
    scn.render.resolution_y = 300
    scn.render.film_transparent = False
    scn.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("PreviewWorld")
    scn.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.74, 0.76, 0.80, 1.0)
    for name, col in PREVIEW_TINTS.items():
        m = bpy.data.materials[name]
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (col[0], col[1], col[2], 1.0)
        bsdf.inputs["Roughness"].default_value = 0.85
    sun = bpy.data.lights.new("Sun", "SUN")
    sun.energy = 3.2
    sun.angle = math.radians(6.0)
    sun_obj = bpy.data.objects.new("Sun", sun)
    bpy.context.collection.objects.link(sun_obj)
    sun_obj.rotation_euler = Vector((0.55, -0.78, -0.45)).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.cameras.new("Cam")
    cam.type = "ORTHO"
    cam.ortho_scale = 1.8
    cam_obj = bpy.data.objects.new("Cam", cam)
    bpy.context.collection.objects.link(cam_obj)
    scn.camera = cam_obj
    poses = [("idle", 0, "rest"), ("walk", 0, "walk0"), ("walk", 8, "walk8"),
             ("run", 0, "run0"), ("sit", 30, "sit30"), ("groom", 20, "groom20"),
             ("sleep", 40, "sleep40")]

    def shoot(tag, yaw, clip, frame):
        look = Vector((math.sin(yaw), -math.cos(yaw), 0.22)).normalized()
        cam_obj.location = Vector((0.0, 0.0, 0.35)) + look * 2.5
        cam_obj.rotation_euler = (Vector((0.0, 0.0, 0.35)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
        act = bpy.data.actions[clip]
        arm.animation_data.action = act
        try:
            arm.animation_data.action_slot = act.slots[0]
        except Exception:
            pass
        scn.frame_set(frame)
        scn.render.filepath = os.path.join(HERE, "_preview_%s.png" % tag)
        bpy.ops.render.render(write_still=True)

    for clip, frame, tag in poses:
        shoot(tag + "_q34", 0.62, clip, frame)
    arm.animation_data.action = None


def report():
    """Read the GLB back and prove the contract the renderer loads."""
    import json
    import struct

    with open(OUT_GLB, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    nodes = js["nodes"]
    index = dict((n.get("name"), i) for i, n in enumerate(nodes))
    anims = js.get("animations", [])
    skins = js.get("skins", [])
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"] // 3
    print("GLB %s  %.1f KB  %d tris" %
          (os.path.basename(OUT_GLB), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], len(m["primitives"])) for m in js["meshes"]])
    print("  mats   %s" % [m["name"] for m in js.get("materials", [])])
    print("  skin   joints %d" % len(skins[0]["joints"]))
    for a in anims:
        acc = js["accessors"][a["samplers"][0]["input"]]
        interp = sorted(set(s.get("interpolation") for s in a["samplers"]))
        print("  clip   %-6s ch %2d  keys %d  %.2f..%.2f s  %s" %
              (a["name"], len(a["channels"]), acc["count"],
               acc["min"][0], acc["max"][0], ",".join(interp)))
    assert len(skins) == 1 and len(skins[0]["joints"]) == 11, "one 11-bone skin"
    assert sorted(a["name"] for a in anims) == sorted(CLIP_NAMES), "6 named clips"
    for name in ("CatRig", "CatBody", "head", "spine", "hip", "tail",
                 "leg_fl", "leg_fr", "leg_bl", "leg_br") + tuple(b[0] for b in BONES):
        assert name in index, "missing node " + name
    print("  OK")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "CONSTANT"
    scn = bpy.context.scene
    scn.render.fps = FPS
    scn.render.fps_base = 1.0
    arm = build_armature()
    mats = build_materials()
    build_body().to_object(mats, arm=arm)
    build_actions(arm)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB, export_format="GLB", export_animation_mode="ACTIONS",
        export_force_sampling=False, export_optimize_animation_size=False,
        export_nla_strips=False, export_anim_slide_to_zero=True,
        export_morph=False, export_texcoords=False)
    report()
    if os.environ.get("CAT_ORANGE_PREVIEW") == "1":
        preview(arm)


if __name__ == "__main__":
    main()

