"""
scripts/blender/hero_rig.py - E35-L2 - the universal hero rig (D126 - D128 - D140).

Authoring script for assets/models/hero_rig.glb. Scripted modelling only (D140):
run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/hero_rig.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/hero_rig.glb

What it builds (bible 14):
  * armature `HeroRig` - 17 bones, rest pose = arms down, facing -Y, origin at
    the feet, 1 tile = 1 unit (D128 sockets: hand_r - hand_l - spine - head - hip)
  * `HeroBody` - ONE skinned mesh, chunky flat-shaded parts, rigid weights
    (every vertex weight 1.0 on exactly one bone -> the toy look, D126)
  * 6 identity pieces, bone-parented to `head`, picked per hero by the renderer
  * `weapon_sword` (hand_r) and `shield_round` (hand_l), bone-parented on the hand
  * 17 actions: idle - battle_idle - walk - attack - cast - hit - chop - mine - fish - downed -
 *   dodge - parry + skill_woodcut - skill_mine - skill_forage - skill_fish -
 *   skill_craft (F0006 life-skill loops; frame 0 == last frame).
    Key poses only, CONSTANT interpolation -> glTF STEP samplers (holds, no
    in-between smoothing)
  * named materials = the renderer's tint slots (Rig.tint swaps them for the
    stepped ramp of the hero's palette)

Blender axes: X = the hero's LEFT, -Y = the hero's FRONT, +Z = up.
"""

import math
import os
import sys

import bpy
import bmesh
from mathutils import Euler, Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(DIR, "hero_rig.glb")

if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bevel  # T0101 - 1-segment bevel + smooth normals

# T0101: 45 deg chamfers the 90-degree box corners of the body and leaves the
# 41.8-degree icosphere head facets alone.  1 tile = 1 unit -> 8 mm chamfer.
BEVEL_WIDTH = 0.008
BEVEL_ANGLE = 45.0

FPS = 50  # 1 frame = 0.02 s -> 0.30 / 0.48 / 0.56 s clips land on whole frames
X = (1.0, 0.0, 0.0)
Y = (0.0, 1.0, 0.0)
Z = (0.0, 0.0, 1.0)

# The tint slots (bible 14.2). diffuse_color is a neutral grey - the game
# replaces every material by name, so the GLB only carries the NAME.
SLOTS = ("skin", "hair", "cloak", "armor", "accent", "blade", "grip", "guard", "shield")
SLOT_GREY = {
    "skin": 0.80, "hair": 0.30, "cloak": 0.36, "armor": 0.62, "accent": 0.74,
    "blade": 0.82, "grip": 0.26, "guard": 0.68, "shield": 0.56,
}


# --- primitives: (verts, faces) with outward winding -------------------------
def box(x0, x1, y0, y1, z0, z1):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def taper(cx, cy, z0, z1, bot, top, dx0=0.0, dx1=0.0, dy0=0.0, dy1=0.0):
    """A box whose bottom half-size is `bot` (hx, hy) and top is `top`,
    centred on (cx + dx, cy + dy) at each end - the chunky tapered limb."""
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
    """An n-gon prism / cone along +Z (r0 at z0, r1 at z1; r1 = 0 -> a point)."""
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
    """A low-poly icosphere (subdiv 1 = 20 tris -> the faceted toy head)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    bm.verts.index_update()
    v = [tuple(p.co) for p in bm.verts]
    f = [tuple(p.index for p in fc.verts) for fc in bm.faces]
    bm.free()
    return v, f


# --- the mesh builder --------------------------------------------------------
class Builder(object):
    """Accumulates flat-shaded parts into ONE mesh: vertices, faces, a material
    slot name per face and a bone group name per vertex (rigid weights)."""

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
        """Build the Blender object.  arm + bone -> a bone-parented prop placed
        at `world`;  arm only -> the skinned body;  no arm -> a plain object."""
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
        # safety net on winding: every part is its own island, so recalc gives
        # each shell outward normals whatever its local orientation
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


# --- the armature (D128: 17 bones, sockets hand_r - hand_l - spine - head - hip)
BONES = [
    # name,          head,                  tail,                    parent,        connected
    ("root",       (0.000, 0.000, 0.00), (0.000, 0.000, 0.16), None,         False),
    ("hip",        (0.000, 0.000, 0.76), (0.000, 0.000, 0.88), "root",       False),
    ("spine",      (0.000, 0.000, 0.88), (0.000, 0.000, 1.06), "hip",        True),
    ("chest",      (0.000, 0.000, 1.06), (0.000, 0.000, 1.24), "spine",      True),
    ("head",       (0.000, 0.000, 1.24), (0.000, 0.000, 1.55), "chest",      True),
    ("upperarm_l", (0.245, 0.000, 1.14), (0.285, 0.000, 0.90), "chest",      False),
    ("lowerarm_l", (0.285, 0.000, 0.90), (0.300, 0.000, 0.68), "upperarm_l", True),
    ("hand_l",     (0.300, 0.000, 0.68), (0.310, 0.000, 0.58), "lowerarm_l", True),
    ("upperarm_r", (-0.245, 0.000, 1.14), (-0.285, 0.000, 0.90), "chest",     False),
    ("lowerarm_r", (-0.285, 0.000, 0.90), (-0.300, 0.000, 0.68), "upperarm_r", True),
    ("hand_r",     (-0.300, 0.000, 0.68), (-0.310, 0.000, 0.58), "lowerarm_r", True),
    ("thigh_l",    (0.105, 0.000, 0.74), (0.105, 0.000, 0.40), "hip",         False),
    ("shin_l",     (0.105, 0.000, 0.40), (0.105, 0.000, 0.10), "thigh_l",     True),
    ("foot_l",     (0.105, 0.000, 0.10), (0.105, -0.20, 0.04), "shin_l",      True),
    ("thigh_r",    (-0.105, 0.000, 0.74), (-0.105, 0.000, 0.40), "hip",       False),
    ("shin_r",     (-0.105, 0.000, 0.40), (-0.105, 0.000, 0.10), "thigh_r",   True),
    ("foot_r",     (-0.105, 0.000, 0.10), (-0.105, -0.20, 0.04), "shin_r",    True),
]


def build_armature():
    ad = bpy.data.armatures.new("HeroRig")
    arm = bpy.data.objects.new("HeroRig", ad)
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


# --- HeroBody: one skinned mesh, rigid weights -------------------------------
def build_body():
    """The universal hero body.  Materials: armor (plate + boots), cloak (cloth),
    skin (hands + head), accent (belt).  Every part overlaps its neighbour a
    little so a bent joint shows no gap (rigid weights, D126)."""
    b = Builder("HeroBody")
    for side, s in (("l", 1.0), ("r", -1.0)):
        # leg: boot, greave, trouser
        b.add(box(s * 0.105 - 0.072, s * 0.105 + 0.072, -0.215, 0.080, 0.000, 0.115),
              "armor", "foot_" + side)
        b.add(taper(s * 0.105, 0.0, 0.115, 0.420, (0.062, 0.068), (0.078, 0.084)),
              "armor", "shin_" + side)
        b.add(taper(s * 0.105, 0.0, 0.420, 0.760, (0.078, 0.086), (0.098, 0.102)),
              "cloak", "thigh_" + side)
        # arm: hand, bracer, sleeve
        b.add(taper(s * 0.302, 0.0, 0.560, 0.700, (0.046, 0.050), (0.052, 0.056)),
              "skin", "hand_" + side)
        b.add(taper(s * 0.288, 0.0, 0.680, 0.920, (0.056, 0.056), (0.062, 0.062)),
              "armor", "lowerarm_" + side)
        b.add(taper(s * 0.255, 0.0, 0.900, 1.145, (0.060, 0.060), (0.072, 0.072)),
              "cloak", "upperarm_" + side)
        # pauldron rides the upper arm so it swings with it
        b.add(taper(s * 0.228, 0.0, 1.100, 1.250, (0.090, 0.120), (0.072, 0.100)),
              "armor", "upperarm_" + side)
    # hips, belt, torso, breastplate, neck
    b.add(taper(0.0, 0.0, 0.700, 0.880, (0.150, 0.100), (0.162, 0.106)), "cloak", "hip")
    b.add(taper(0.0, 0.0, 0.860, 0.925, (0.172, 0.113), (0.170, 0.111)), "accent", "hip")
    b.add(taper(0.0, 0.0, 0.900, 1.080, (0.158, 0.100), (0.180, 0.112)), "cloak", "spine")
    b.add(taper(0.0, 0.0, 1.060, 1.235, (0.190, 0.116), (0.206, 0.122)), "armor", "chest")
    b.add(taper(0.0, 0.0, 1.200, 1.300, (0.072, 0.072), (0.068, 0.068)), "skin", "chest")
    # cape behind the back, hanging from the shoulders
    b.add(taper(0.0, 0.168, 0.660, 1.260, (0.168, 0.034), (0.196, 0.030)), "cloak", "spine")
    # head
    b.add(ball(0.175, 1), "skin", "head",
          Matrix.Translation((0.0, 0.005, 1.375)) @ Matrix.Diagonal((1.0, 0.96, 1.02, 1.0)))
    return b


# --- the 6 identity pieces + the gear props (bone-parented) ------------------
def helm_parts(b, with_guard=True):
    b.add(taper(0.0, 0.005, 1.440, 1.600, (0.190, 0.190), (0.130, 0.130)), "armor")
    b.add(box(-0.198, 0.198, -0.200, 0.200, 1.395, 1.455), "armor")
    b.add(box(-0.192, 0.192, 0.150, 0.210, 1.240, 1.450), "armor")
    if with_guard:
        b.add(box(-0.028, 0.028, -0.208, -0.170, 1.270, 1.450), "armor")


def hair_cap(b):
    b.add(box(-0.180, 0.180, -0.170, 0.190, 1.470, 1.580), "hair")
    b.add(box(-0.180, 0.180, 0.150, 0.205, 1.250, 1.530), "hair")
    b.add(box(-0.160, 0.160, -0.190, -0.150, 1.470, 1.540), "hair")
    b.add(box(0.165, 0.200, -0.120, 0.170, 1.330, 1.530), "hair")
    b.add(box(-0.200, -0.165, -0.120, 0.170, 1.330, 1.530), "hair")


def build_identity(name):
    """One identity piece, built in world rest coordinates.  It is bone-parented
    to `head` with an identity world matrix, so it rides the skull."""
    b = Builder(name)
    if name == "id_hood":
        b.add(box(-0.185, 0.185, -0.150, 0.215, 1.470, 1.585), "cloak")     # top
        b.add(box(0.170, 0.212, -0.110, 0.190, 1.230, 1.520), "cloak")      # left
        b.add(box(-0.212, -0.170, -0.110, 0.190, 1.230, 1.520), "cloak")    # right
        b.add(box(-0.185, 0.185, 0.170, 0.225, 1.200, 1.560), "cloak")      # back
        b.add(box(-0.170, 0.170, -0.218, -0.140, 1.520, 1.585), "cloak")    # brow
        b.add(taper(0.0, 0.195, 1.090, 1.240, (0.150, 0.040), (0.185, 0.055)), "cloak")
    elif name == "id_helm":
        helm_parts(b, with_guard=True)
    elif name == "id_horned":
        helm_parts(b, with_guard=False)
        for s in (1.0, -1.0):
            m = (Matrix.Translation((s * 0.160, 0.020, 1.470))
                 @ Matrix.Rotation(math.radians(s * 58.0), 4, "Y")
                 @ Matrix.Rotation(math.radians(-12.0), 4, "X"))
            b.add(prism(0.058, 0.0, 0.0, 0.300, 5), "armor", None, m)
    elif name == "id_hair_short":
        hair_cap(b)
        b.add(box(-0.150, 0.150, -0.185, -0.140, 1.540, 1.600), "hair")     # quiff
    elif name == "id_hair_long":
        hair_cap(b)
        b.add(box(-0.170, 0.170, 0.160, 0.230, 1.020, 1.320), "hair")      # fall
        b.add(box(0.150, 0.200, 0.040, 0.180, 1.060, 1.400), "hair")        # left lock
        b.add(box(-0.200, -0.150, 0.040, 0.180, 1.060, 1.400), "hair")      # right lock
    elif name == "id_circlet":
        b.add(box(-0.186, 0.186, -0.190, -0.160, 1.410, 1.470), "accent")   # front
        b.add(box(-0.186, 0.186, 0.150, 0.180, 1.410, 1.470), "accent")     # back
        b.add(box(0.160, 0.190, -0.170, 0.160, 1.410, 1.470), "accent")     # left
        b.add(box(-0.190, -0.160, -0.170, 0.160, 1.410, 1.470), "accent")   # right
        b.add(box(-0.048, 0.048, -0.206, -0.170, 1.420, 1.510), "armor")    # gem
    else:
        raise ValueError("unknown identity piece: " + name)
    return b


IDENTITIES = ("id_hood", "id_helm", "id_horned", "id_hair_short", "id_hair_long", "id_circlet")


# --- the gear props: origin at the grip, +Z along the weapon -----------------
def build_sword():
    """`weapon_sword` - origin at the grip centre, blade along +Z."""
    b = Builder("weapon_sword")
    b.add(prism(0.030, 0.030, -0.100, 0.100, 6), "grip")
    b.add(box(-0.048, 0.048, -0.048, 0.048, -0.160, -0.100), "guard")           # pommel
    b.add(box(-0.118, 0.118, -0.028, 0.028, 0.100, 0.142), "guard")             # crossguard
    b.add(taper(0.0, 0.0, 0.142, 0.720, (0.050, 0.015), (0.036, 0.011)), "blade")
    b.add(taper(0.0, 0.0, 0.720, 0.810, (0.036, 0.011), (0.004, 0.004)), "blade")
    b.add(taper(0.0, 0.0, 0.142, 0.186, (0.054, 0.018), (0.050, 0.015)), "guard")   # ricasso collar
    b.add(box(-0.008, 0.008, 0.016, 0.022, 0.190, 0.680), "blade")                   # raised fuller
    b.add(box(-0.152, -0.116, -0.024, 0.024, 0.094, 0.148), "guard")                # left quillon cap
    b.add(box(0.116, 0.152, -0.024, 0.024, 0.094, 0.148), "guard")                  # right quillon cap
    b.add(prism(0.028, 0.000, -0.208, -0.160, 6), "guard")                          # pommel cap
    b.add(box(-0.022, 0.022, -0.022, 0.022, -0.148, -0.112), "accent")              # pommel gem
    return b


def build_shield():
    """`shield_round` - an 8-sided board in the XZ plane, facing -Y (forward)."""
    b = Builder("shield_round")
    face = Matrix.Rotation(math.radians(90.0), 4, "X")
    b.add(prism(0.250, 0.250, -0.022, 0.022, 8), "shield", None, face)
    b.add(prism(0.272, 0.272, -0.016, 0.016, 8), "guard", None, face)           # rim
    b.add(prism(0.080, 0.050, 0.020, 0.078, 8), "guard", None, face)            # boss
    b.add(prism(0.038, 0.020, 0.078, 0.100, 8), "accent", None, face)           # boss gem
    b.add(prism(0.166, 0.166, 0.020, 0.034, 8), "guard", None, face)            # inner ring rib
    for i in range(4):                                                          # rivets on the rim
        a = 2.0 * math.pi * i / 4.0
        rm = (Matrix.Translation((0.242 * math.cos(a), 0.026, 0.242 * math.sin(a)))
              @ Matrix.Rotation(math.radians(90.0), 4, "X"))
        b.add(prism(0.014, 0.014, -0.010, 0.010, 4), "accent", None, rm)
    return b


# --- weapon-family gear props: grip-origin origin, blade along +Z -------------
# These are driven by the equipped item's weapon family in gear.js / sfx.js:
# greatsword (glacier_blade), staff (storm_staff), dagger (viper_dagger),
# spear (sunlit_spear), bow (hunters_bow). sword keeps weapon_sword.
def build_greatsword():
    """`wp_greatsword` - origin at grip centre, broad two-handed blade along +Z."""
    b = Builder("wp_greatsword")
    b.add(prism(0.040, 0.040, -0.100, 0.100, 6), "grip")
    b.add(box(-0.055, 0.055, -0.055, 0.055, -0.160, -0.100), "guard")
    b.add(box(-0.150, 0.150, -0.028, 0.028, 0.100, 0.170), "guard")
    b.add(taper(0.0, 0.0, 0.170, 1.100, (0.070, 0.030), (0.026, 0.014)), "blade")
    b.add(taper(0.0, 0.0, 1.100, 1.300, (0.026, 0.014), (0.006, 0.006)), "blade")
    b.add(taper(0.0, 0.0, 0.170, 0.218, (0.076, 0.034), (0.070, 0.030)), "guard")   # ricasso collar
    b.add(box(-0.016, 0.016, 0.028, 0.040, 0.260, 1.040), "blade")                   # raised fuller
    b.add(box(-0.194, -0.148, -0.024, 0.024, 0.102, 0.172), "guard")                # left quillon cap
    b.add(box(0.148, 0.194, -0.024, 0.024, 0.102, 0.172), "guard")                  # right quillon cap
    b.add(prism(0.038, 0.000, -0.204, -0.160, 6), "guard")                          # pommel cap
    b.add(box(-0.026, 0.026, -0.026, 0.026, -0.152, -0.114), "accent")              # pommel gem
    return b


def build_staff():
    """`wp_staff` - origin at grip centre, rod along +Z with crystal head."""
    b = Builder("wp_staff")
    b.add(prism(0.020, 0.020, -0.100, 0.100, 6), "grip")
    b.add(prism(0.035, 0.035, 0.100, 0.950, 6), "guard")
    b.add(box(-0.060, 0.060, -0.060, 0.060, 0.950, 1.010), "blade")
    b.add(prism(0.052, 0.000, 1.010, 1.130, 6), "blade")                             # crystal point
    b.add(prism(0.070, 0.070, 0.920, 0.952, 6), "guard")                             # mount collar
    b.add(prism(0.040, 0.040, -0.160, -0.100, 6), "guard")                           # lower ferrule
    b.add(box(-0.046, 0.046, -0.046, 0.046, 0.360, 0.400), "accent")                  # rune ring 1
    b.add(box(-0.046, 0.046, -0.046, 0.046, 0.560, 0.600), "accent")                  # rune ring 2
    b.add(box(-0.046, 0.046, -0.046, 0.046, 0.760, 0.800), "accent")                  # rune ring 3
    return b


def build_dagger():
    """`wp_dagger` - origin at grip centre, small bladed weapon along +Z."""
    b = Builder("wp_dagger")
    b.add(prism(0.024, 0.024, -0.100, 0.100, 6), "grip")
    b.add(box(-0.038, 0.038, -0.040, 0.040, -0.120, -0.100), "guard")
    b.add(taper(0.0, 0.0, -0.100, 0.260, (0.050, 0.016), (0.020, 0.008)), "blade")
    b.add(box(-0.066, -0.038, -0.016, 0.016, -0.116, -0.104), "guard")              # left quillon
    b.add(box(0.038, 0.066, -0.016, 0.016, -0.116, -0.104), "guard")                # right quillon
    b.add(prism(0.022, 0.000, -0.158, -0.120, 6), "guard")                          # pommel cap
    b.add(box(-0.006, 0.006, 0.016, 0.022, -0.090, 0.220), "blade")                  # raised midrib
    return b

# --- F0014: shield variants - kite (tapered board) + tower (tall rectangle) ---
def build_warhammer():
    """`wp_warhammer` - heavy two-hand hammer: thick haft, block head, top spike."""
    b = Builder("wp_warhammer")
    b.add(prism(0.032, 0.032, -0.100, 0.100, 6), "grip")
    b.add(prism(0.040, 0.040, -0.180, -0.100, 6), "guard")                          # pommel
    b.add(box(-0.034, 0.034, -0.034, 0.034, 0.100, 0.560), "grip")                  # haft
    b.add(box(-0.160, 0.160, -0.055, 0.055, 0.560, 0.760), "blade")                 # head
    b.add(box(-0.172, 0.172, -0.067, 0.067, 0.590, 0.730), "guard")                 # head band
    b.add(box(-0.014, 0.014, -0.140, -0.055, 0.640, 0.680), "guard")                # back spike
    b.add(box(-0.016, 0.016, -0.016, 0.016, 0.760, 0.840), "guard")                 # crown post
    b.add(prism(0.030, 0.000, 0.840, 0.920, 6), "blade")                            # top spike
    return b


def build_crossbow():
    """`wp_crossbow` - stock + recurved limbs spreading along X, facing +Z."""
    b = Builder("wp_crossbow")
    b.add(prism(0.030, 0.030, -0.100, 0.100, 6), "grip")
    b.add(box(-0.034, 0.034, -0.034, 0.034, 0.100, 0.520), "blade")                 # stock
    b.add(box(-0.040, 0.040, -0.040, 0.040, 0.480, 0.560), "guard")                 # prod housing
    b.add(box(-0.560, -0.440, -0.012, 0.012, 0.500, 0.620), "blade")                # limb l
    b.add(box(0.440, 0.560, -0.012, 0.012, 0.500, 0.620), "blade")                  # limb r
    b.add(box(-0.460, -0.380, -0.008, 0.008, 0.560, 0.640), "guard")                # nock l
    b.add(box(0.380, 0.460, -0.008, 0.008, 0.560, 0.640), "guard")                  # nock r
    b.add(box(-0.008, 0.008, -0.008, 0.008, 0.560, 0.720), "blade")                 # bolt channel
    b.add(box(-0.012, 0.012, -0.012, 0.012, -0.150, -0.100), "guard")               # trigger guard
    return b


def build_wand():
    """`wp_wand` - slender short rod ending in a faceted crystal tip."""
    b = Builder("wp_wand")
    b.add(prism(0.014, 0.014, -0.100, 0.100, 6), "grip")
    b.add(prism(0.020, 0.020, 0.100, 0.140, 6), "guard")                            # ferrule
    b.add(prism(0.012, 0.012, 0.140, 0.520, 6), "blade")                            # rod
    b.add(prism(0.030, 0.030, 0.500, 0.540, 6), "guard")                            # mount collar
    b.add(prism(0.052, 0.000, 0.540, 0.660, 6), "blade")                            # crystal tip
    b.add(box(-0.026, 0.026, -0.026, 0.026, 0.300, 0.330), "accent")                 # rune ring
    return b


# --- F0014: shield variants - kite (tapered board) + tower (tall rectangle) ---
def build_shield_kite():
    """`shield_kite` - tapered kite board (wide top, pointed foot) facing -Y."""
    b = Builder("shield_kite")
    b.add(taper(0.0, 0.0, -0.360, 0.180, (0.018, 0.026), (0.240, 0.026)), "shield")
    b.add(taper(0.0, 0.0, -0.390, 0.200, (0.028, 0.016), (0.252, 0.016)), "guard")
    face = Matrix.Rotation(math.radians(90.0), 4, "X")
    b.add(prism(0.080, 0.050, 0.020, 0.078, 8), "guard", None, face)              # boss
    b.add(prism(0.038, 0.020, 0.078, 0.100, 8), "accent", None, face)            # boss gem
    return b


def build_shield_tower():
    """`shield_tower` - tall rectangular tower board facing -Y."""
    b = Builder("shield_tower")
    face = Matrix.Rotation(math.radians(90.0), 4, "X")
    b.add(box(-0.200, 0.200, -0.380, 0.300, -0.022, 0.022), "shield", None, face)
    b.add(box(-0.222, 0.222, -0.402, 0.322, -0.014, 0.014), "guard", None, face)
    b.add(box(-0.160, 0.160, -0.050, -0.020, 0.022, 0.040), "accent", None, face)
    b.add(prism(0.090, 0.055, 0.022, 0.082, 8), "guard", None, face)              # boss
    b.add(prism(0.042, 0.022, 0.082, 0.104, 8), "accent", None, face)            # boss gem
    return b


# --- weapon rest poses: defined after SWORD_REST / SHIELD_REST below ---------


def build_spear():
    """`wp_spear` - origin at grip centre, long shaft + leaf head along +Z."""
    b = Builder("wp_spear")
    b.add(prism(0.022, 0.022, -0.100, 0.100, 6), "grip")
    b.add(prism(0.030, 0.030, 0.100, 1.450, 6), "guard")
    b.add(prism(0.055, 0.000, 1.450, 1.750, 6), "blade")
    b.add(taper(0.0, 0.0, 1.430, 1.520, (0.048, 0.024), (0.044, 0.020)), "guard")    # socket collar
    b.add(box(-0.008, 0.008, 0.055, 0.061, 1.500, 1.700), "blade")                  # leaf midrib
    b.add(prism(0.026, 0.026, -0.160, -0.100, 6), "guard")                           # butt ferrule
    b.add(box(-0.032, 0.032, -0.032, 0.032, 0.920, 0.960), "accent")                 # binding ring
    return b


def build_bow():
    """`wp_bow` - origin at grip centre, short bow limbs ±0.55 + string along +Z."""
    b = Builder("wp_bow")
    b.add(prism(0.026, 0.026, -0.100, 0.100, 6), "grip")
    b.add(prism(0.045, 0.000, 0.100, 0.550, 6), "blade")
    b.add(prism(0.045, 0.000, -0.550, -0.100, 6), "blade")
    b.add(prism(0.030, 0.014, 0.520, 0.560, 6), "guard")                             # upper nock
    b.add(prism(0.030, 0.014, -0.560, -0.520, 6), "guard")                           # lower nock
    b.add(prism(0.034, 0.034, -0.020, 0.020, 6), "grip")                             # wrapped grip band
    b.add(box(-0.004, 0.004, -0.050, -0.036, 0.150, 0.520), "accent")                 # upper limb lacing
    b.add(box(-0.004, 0.004, 0.036, 0.050, -0.520, -0.150), "accent")                 # lower limb lacing
    return b


# --- weapon-family variants: F0014 added wp_warhammer / wp_crossbow / wp_wand ---
def build_warhammer():
    """`wp_warhammer` - heavy two-hand hammer: thick haft, block head, top spike."""
    b = Builder("wp_warhammer")
    b.add(prism(0.032, 0.032, -0.100, 0.100, 6), "grip")
    b.add(prism(0.040, 0.040, -0.180, -0.100, 6), "guard")                          # pommel
    b.add(box(-0.034, 0.034, -0.034, 0.034, 0.100, 0.560), "grip")                  # haft
    b.add(box(-0.160, 0.160, -0.055, 0.055, 0.560, 0.760), "blade")                 # head
    b.add(box(-0.172, 0.172, -0.067, 0.067, 0.590, 0.730), "guard")                 # head band
    b.add(box(-0.014, 0.014, -0.140, -0.055, 0.640, 0.680), "guard")                # back spike
    b.add(box(-0.016, 0.016, -0.016, 0.016, 0.760, 0.840), "guard")                 # crown post
    b.add(prism(0.030, 0.000, 0.840, 0.920, 6), "blade")                            # top spike
    return b


def build_crossbow():
    """`wp_crossbow` - stock + recurved limbs spreading along X, facing +Z."""
    b = Builder("wp_crossbow")
    b.add(prism(0.030, 0.030, -0.100, 0.100, 6), "grip")
    b.add(box(-0.034, 0.034, -0.034, 0.034, 0.100, 0.520), "blade")                 # stock
    b.add(box(-0.040, 0.040, -0.040, 0.040, 0.480, 0.560), "guard")                 # prod housing
    b.add(box(-0.560, -0.440, -0.012, 0.012, 0.500, 0.620), "blade")                # limb l
    b.add(box(0.440, 0.560, -0.012, 0.012, 0.500, 0.620), "blade")                  # limb r
    b.add(box(-0.460, -0.380, -0.008, 0.008, 0.560, 0.640), "guard")                # nock l
    b.add(box(0.380, 0.460, -0.008, 0.008, 0.560, 0.640), "guard")                  # nock r
    b.add(box(-0.008, 0.008, -0.008, 0.008, 0.560, 0.720), "blade")                 # bolt channel
    b.add(box(-0.012, 0.012, -0.012, 0.012, -0.150, -0.100), "guard")               # trigger guard
    return b


def build_wand():
    """`wp_wand` - slender short rod ending in a faceted crystal tip."""
    b = Builder("wp_wand")
    b.add(prism(0.014, 0.014, -0.100, 0.100, 6), "grip")
    b.add(prism(0.020, 0.020, 0.100, 0.140, 6), "guard")                            # ferrule
    b.add(prism(0.012, 0.012, 0.140, 0.520, 6), "blade")                            # rod
    b.add(prism(0.030, 0.030, 0.500, 0.540, 6), "guard")                            # mount collar
    b.add(prism(0.052, 0.000, 0.540, 0.660, 6), "blade")                            # crystal tip
    b.add(box(-0.026, 0.026, -0.026, 0.026, 0.300, 0.330), "accent")                 # rune ring
    return b


# --- weapon rest poses: defined after SWORD_REST / SHIELD_REST below ---------


SWORD_REST = (Matrix.Translation((-0.300, -0.060, 0.605))
              @ Matrix.Rotation(math.radians(-20.0), 4, "X")
              @ Matrix.Rotation(math.radians(-28.0), 4, "Y"))
SHIELD_REST = (Matrix.Translation((0.335, -0.075, 0.640))
               @ Matrix.Rotation(math.radians(-6.0), 4, "Z"))


# --- the 5 clips: key poses only (STEP interpolation) ------------------------
# A pose maps bone -> (rotations, location).  Rotations are (WORLD axis, deg)
# pairs applied in order, so the signs read the same on any bone whatever its
# roll:  +X leans an upright bone FORWARD (-Y) and swings a hanging limb BACK;
# +Z yaws to the hero's right;  +Y tilts an upright bone to the hero's LEFT.
# A location is an armature-space offset in units (root = whole body bob).
def mirror(pose):
    """Swap _l / _r and flip the sideways axes - the other half of a walk cycle."""
    out = {}
    for name, entry in pose.items():
        rots, loc = split(entry)
        if name.endswith("_l"):
            name = name[:-2] + "_r"
        elif name.endswith("_r"):
            name = name[:-2] + "_l"
        out[name] = ([(ax, d if ax is X else -d) for ax, d in rots],
                     (-loc[0], loc[1], loc[2]) if loc else None)
    return out


def split(v):
    """A bone entry: [rots] or ([rots], loc)."""
    return v if isinstance(v, tuple) else (v, None)


# --- pose blending helpers (T0157 fluid animations) ---------------------------------
# p1/p2 are poses {bone: [rots] | ([rots], loc)}.  Missing axes / locs read as 0.
def _axis_map(entry):
    rots, loc = split(entry)
    m = {}
    for axis, deg in rots:
        m[axis] = m.get(axis, 0.0) + deg
    return m, loc


def blend(p1, p2, t):
    """Interpolate pose p1 -> p2 at t in [0,1] (missing axes / locs are neutral)."""
    out = {}
    for name in set(p1) | set(p2):
        a1, l1 = _axis_map(p1.get(name, []))
        a2, l2 = _axis_map(p2.get(name, []))
        axes = set(a1) | set(a2)
        rots = [(ax, a1.get(ax, 0.0) * (1 - t) + a2.get(ax, 0.0) * t)
                for ax in axes]
        rots = [(ax, v) for ax, v in rots if abs(v) > 1e-6]
        loc = None
        if l1 or l2:
            L1 = l1 if l1 is not None else (0.0, 0.0, 0.0)
            L2 = l2 if l2 is not None else (0.0, 0.0, 0.0)
            loc = tuple(a * (1 - t) + b * t for a, b in zip(L1, L2))
            loc = tuple(round(v, 6) for v in loc)
        if rots or loc:
            out[name] = (rots, loc) if loc is not None else rots
    return out


def dense_keys(keys, step=4):
    """Insert linearly-interpolated intermediate keyframes between consecutive keys
    at ~step frames apart (FPS 50).  Keeps original beat frames and clip duration."""
    out = []
    for i in range(len(keys) - 1):
        f1, p1 = keys[i]
        f2, p2 = keys[i + 1]
        out.append((f1, p1))
        gap = f2 - f1
        k = 1
        while f1 + k * step < f2 - 1e-6:
            t = (k * step) / gap
            out.append((f1 + k * step, blend(p1, p2, t)))
            k += 1
    out.append(keys[-1])
    return out


# Frames at FPS 50.  Durations (bible 14.5): idle 1.00 s loop, walk 0.60 s
# loop, attack 0.48 s, cast 0.56 s, hit 0.30 s.
# Arm swing per Ticket 58: symmetric ±ARM_SWING around single axis X.
ARM_SWING = 30.0

# T0085 battle_idle stance loop ported from char_kit.py (_BI_A / _BI_B).
# Bent knees, staggered feet, weapon arm up ready, off-hand forward;
# two-beat combat breathing, frame 0 == last frame -> seamless loop.
_BI_A = {
    "root": ([], (0.0, 0.0, -0.035)),
    "hip": [(Z, 6)],
    "spine": [(X, 7)], "chest": [(X, 4), (Z, -6)], "head": [(X, -7)],
    "thigh_l": [(X, -24)], "shin_l": [(X, 20)], "foot_l": [(X, -4)],
    "thigh_r": [(X, 14)], "shin_r": [(X, 26)], "foot_r": [(X, -32)],
    "upperarm_r": [(X, -34), (Y, -8)], "lowerarm_r": [(X, -58)], "hand_r": [(X, 18)],
    "upperarm_l": [(X, -18), (Y, -6)], "lowerarm_l": [(X, -44)], "hand_l": [(X, 26)],
}
_BI_B = {
    "root": ([], (0.0, 0.0, -0.020)),
    "hip": [(Z, 6)],
    "spine": [(X, 9)], "chest": [(X, 6), (Z, -6)], "head": [(X, -9)],
    "thigh_l": [(X, -24)], "shin_l": [(X, 20)], "foot_l": [(X, -4)],
    "thigh_r": [(X, 14)], "shin_r": [(X, 26)], "foot_r": [(X, -32)],
    "upperarm_r": [(X, -30), (Y, -8)], "lowerarm_r": [(X, -54)], "hand_r": [(X, 16)],
    "upperarm_l": [(X, -16), (Y, -6)], "lowerarm_l": [(X, -40)], "hand_l": [(X, 24)],
}

_WALK_A = {
    "thigh_l": [(X, -28)], "shin_l": [(X, 16)], "foot_l": [(X, -8)],
    "thigh_r": [(X, 22)], "shin_r": [(X, 26)], "foot_r": [(X, 14)],
    "upperarm_r": [(X, -22)], "lowerarm_r": [(X, -18)],
    "upperarm_l": [(X, 18)], "lowerarm_l": [(X, -12)],
    "hand_r": [(X, -ARM_SWING)], "hand_l": [(X, ARM_SWING)],
    "spine": [(X, 5)], "chest": [(Z, 6)], "head": [(X, -2)],
    "root": ([], (0.0, 0.0, -0.015)),
}
_WALK_B = {
    "thigh_l": [(X, -4)], "shin_l": [(X, 24)], "foot_l": [(X, 6)],
    "thigh_r": [(X, 4)], "shin_r": [(X, 10)], "foot_r": [(X, 0)],
    "upperarm_r": [(X, -4)], "lowerarm_r": [(X, -14)],
    "upperarm_l": [(X, 4)], "lowerarm_l": [(X, -14)],
    "hand_r": [(X, ARM_SWING)], "hand_l": [(X, -ARM_SWING)],
    "spine": [(X, 4)], "head": [(X, -1)],
    "root": ([], (0.0, 0.0, 0.020)),
}

CLIPS = {
    "idle": [
        (0, {"spine": [(X, 1)], "head": [(X, -1)]}),
        (12, {"spine": [(X, -1)], "chest": [(X, -2)], "head": [(X, 1.5)],
              "upperarm_l": [(Y, -3)], "upperarm_r": [(Y, 3)],
              "root": ([], (0.0, 0.0, 0.012))}),
        (25, {"spine": [(X, 1)], "head": [(X, -0.5)]}),
        (37, {"spine": [(X, 2)], "chest": [(X, 1.5)], "head": [(X, -1.5)],
              "upperarm_l": [(Y, -1)], "upperarm_r": [(Y, 1)],
              "root": ([], (0.0, 0.0, -0.012))}),
        (50, {"spine": [(X, 1)], "head": [(X, -1)]}),
    ],
    "walk": [
        (0, _WALK_A), (8, _WALK_B),
        (15, mirror(_WALK_A)), (23, mirror(_WALK_B)),
        (30, _WALK_A),
    ],
    "attack": [
        (0, {}),
        (5, {"upperarm_r": [(X, 104), (Y, 24)], "lowerarm_r": [(X, -34)],
             "chest": [(Z, -14)], "spine": [(X, -7), (Z, -6)], "head": [(X, -4)],
             "upperarm_l": [(X, -14)], "lowerarm_l": [(X, -20)],
             "root": ([], (0.0, 0.020, 0.012))}),
        (11, {"upperarm_r": [(X, -72), (Y, 6)], "lowerarm_r": [(X, -6)],
              "hand_r": [(X, -22)],
              "chest": [(Z, 12)], "spine": [(X, 13), (Z, 8)], "head": [(X, 5)],
              "upperarm_l": [(X, 22)], "lowerarm_l": [(X, -18)],
              "thigh_r": [(X, -16)], "shin_r": [(X, 14)], "thigh_l": [(X, 14)],
              "root": ([], (0.0, -0.070, -0.030))}),
        (15, {"upperarm_r": [(X, -44)], "lowerarm_r": [(X, -16)],
              "chest": [(Z, 8)], "spine": [(X, 9), (Z, 5)],
              "upperarm_l": [(X, 14)], "lowerarm_l": [(X, -14)],
              "thigh_r": [(X, -10)], "shin_r": [(X, 10)], "thigh_l": [(X, 8)],
              "root": ([], (0.0, -0.060, -0.015))}),
        (24, {}),
    ],
    "cast": [
        (0, {}),
        (7, {"upperarm_r": [(X, -58), (Y, 10)], "lowerarm_r": [(X, -52)],
             "hand_r": [(X, 80)],
             "upperarm_l": [(X, -8), (Y, -10)], "lowerarm_l": [(X, -8)],
             "spine": [(X, -5)], "head": [(X, -5)],
             "root": ([], (0.0, 0.0, 0.010))}),
        (14, {"upperarm_r": [(X, -88), (Y, 12)], "lowerarm_r": [(X, -64)],
              "hand_r": [(X, 112)],
              "upperarm_l": [(X, -12), (Y, -14)], "lowerarm_l": [(X, -12)],
              "spine": [(X, -9)], "chest": [(X, -4)], "head": [(X, -8)],
              "root": ([], (0.0, 0.0, 0.026))}),
        (21, {"upperarm_r": [(X, -66), (Y, 14)], "lowerarm_r": [(X, -40)],
              "hand_r": [(X, 80)],
              "upperarm_l": [(X, -9), (Y, -16)], "lowerarm_l": [(X, -8)],
              "spine": [(X, -3)], "head": [(X, -4)],
              "root": ([], (0.0, 0.0, 0.012))}),
        (28, {}),
    ],
    "hit": [
        (0, {}),
        (3, {"spine": [(X, -15)], "chest": [(X, -6)], "head": [(X, -14)],
             "upperarm_l": [(X, -16), (Y, -12)], "lowerarm_l": [(X, -12)],
             "upperarm_r": [(X, -18), (Y, 14)], "lowerarm_r": [(X, -22)],
             "root": ([], (0.0, 0.060, -0.012))}),
        (7, {"spine": [(X, -9)], "head": [(X, -8)],
             "upperarm_l": [(X, -9), (Y, -8)], "lowerarm_l": [(X, -8)],
             "upperarm_r": [(X, -9), (Y, 8)], "lowerarm_r": [(X, -12)],
             "root": ([], (0.0, 0.045, -0.006))}),
        (11, {"spine": [(X, 4)], "head": [(X, 4)],
              "root": ([], (0.0, 0.012, 0.0))}),
        (15, {}),
    ],
    "chop": [
        (0, {"spine": [(X, -6)], "upperarm_l": [(X, -30)], "upperarm_r": [(X, -30)], "root": ([], (0.0, 0.0, -0.010))}),
        (8, {"spine": [(X, 14)], "upperarm_l": [(X, 18)], "upperarm_r": [(X, 18)], "root": ([], (0.0, -0.010, 0.012))}),
        (12, {"spine": [(X, 2)], "root": ([], (0.0, 0.0, 0.006))}),
        (20, {"spine": [(X, -6)], "upperarm_l": [(X, -30)], "upperarm_r": [(X, -30)], "root": ([], (0.0, 0.0, -0.010))}),
    ],
    "mine": [
        (0, {"spine": [(X, 0)], "upperarm_l": [(X, -8)], "upperarm_r": [(X, -8)], "root": ([], (0.0, 0.0, 0.0))}),
        (6, {"spine": [(X, -12)], "upperarm_l": [(X, -60)], "upperarm_r": [(X, -60)], "root": ([], (0.0, -0.015, 0.0))}),
        (10, {"spine": [(X, 6)], "root": ([], (0.0, 0.008, 0.010))}),
        (16, {"spine": [(X, 0)], "upperarm_l": [(X, -8)], "upperarm_r": [(X, -8)], "root": ([], (0.0, 0.0, 0.0))}),
    ],
    "fish": [
        (0, {"spine": [(X, 1)], "upperarm_l": [(X, -2)], "upperarm_r": [(X, -2)], "root": ([], (0.0, 0.0, 0.005))}),
        (14, {"spine": [(X, 0)], "root": ([], (0.0, 0.0, 0.002))}),
        (28, {"spine": [(X, 1)], "upperarm_l": [(X, -2)], "upperarm_r": [(X, -2)], "root": ([], (0.0, 0.0, 0.005))}),
    ],

    "downed": [
        (0, {"spine": [(X, 1)], "head": [(X, -1)]}),
        (6, {"spine": [(X, 0)], "upperarm_r": [(X, -22)], "lowerarm_r": [(X, -16)], "hand_r": [(X, 112)], "upperarm_l": [(X, -8)], "lowerarm_l": [(X, -8)], "root": ([], (0.0, -0.070, -0.030))}),
        (12, {"spine": [(X, -9)], "head": [(X, -8)], "upperarm_l": [(X, -9)], "upperarm_r": [(X, -9)], "hand_r": [(X, 80)], "upperarm_l": [(X, -9)], "lowerarm_l": [(X, -8)], "root": ([], (0.0, -0.060, -0.015))}),
        (20, {"spine": [(X, 4)], "head": [(X, 5)], "upperarm_r": [(X, -44)], "lowerarm_r": [(X, -16)], "hand_r": [(X, 80)], "upperarm_l": [(X, -14)], "lowerarm_l": [(X, -14)], "thigh_r": [(X, -10)], "shin_r": [(X, 10)], "foot_r": [(X, 0)], "root": ([], (0.0, -0.060, -0.015))}),
        (28, {"spine": [(X, 1)], "upperarm_l": [(X, -2)], "upperarm_r": [(X, -2)], "hand_r": [(X, 112)], "upperarm_l": [(X, -8)], "lowerarm_l": [(X, -8)], "thigh_r": [(X, -16)], "shin_r": [(X, 14)], "foot_r": [(X, 14)], "root": ([], (0.0, 0.0, -0.026))}),
        (32, {"spine": [(X, 0)], "root": ([], (0.0, -0.010, 0.0))}),
    ],
    "dodge": [
        (0, {}),
        (5, {"root": ([], (0.0, 0.0, -0.030)), "spine": [(X, -14)],
             "upperarm_l": [(X, -20)], "upperarm_r": [(X, 20)],
             "head": [(X, -2)]}),
        (10, {}),
    ],
    "parry": [
        (0, {}),
        (4, {"upperarm_l": [(X, 24)], "upperarm_r": [(X, -24)],
             "chest": [(Z, -10)], "spine": [(X, 8)],
             "root": ([], (0.0, 0.0, 0.010))}),
        (8, {}),
    ],
    # T0085 battle_idle - a taut ready stance: bent knees, staggered feet,
    # weapon arm up, off-hand forward; two-beat combat breathing, 1.00 s loop.
    "battle_idle": [
        (0, _BI_A),
        (14, _BI_B),
        (25, _BI_A),
        (39, _BI_B),
        (50, _BI_A),
    ],
    # F0006 life-skill clips - dedicated readable gathering/crafting loops.
    # Every one loops seamlessly (frame 0 == last frame, LINEAR tangents).
    # Woodcut: two-hand overhead/diagonal axe swing, torso twist + follow-through.
    "skill_woodcut": [
        (0, {"spine": [(X, -8)], "chest": [(Z, 4)], "head": [(X, 4)],
             "upperarm_r": [(X, -70), (Y, -14)], "lowerarm_r": [(X, -30)],
             "upperarm_l": [(X, -62), (Y, 10)], "lowerarm_l": [(X, -36)],
             "thigh_l": [(X, -6)], "thigh_r": [(X, 8)],
             "root": ([], (0.0, 0.0, -0.020))}),
        (14, {"spine": [(X, -16)], "chest": [(Z, 6)], "head": [(X, 10)],
              "upperarm_r": [(X, -118), (Y, -6)], "lowerarm_r": [(X, -44)],
              "upperarm_l": [(X, -112), (Y, 8)], "lowerarm_l": [(X, -48)],
              "root": ([], (0.0, 0.0, 0.010))}),
        (26, {"spine": [(X, 18)], "chest": [(Z, -12)], "head": [(X, -12)],
              "upperarm_r": [(X, 26), (Y, 6)], "lowerarm_r": [(X, -8)],
              "upperarm_l": [(X, 18), (Y, -8)], "lowerarm_l": [(X, -12)],
              "thigh_r": [(X, -10)], "thigh_l": [(X, 12)],
              "root": ([], (0.0, -0.060, -0.040))}),
        (36, {"spine": [(X, 10)], "chest": [(Z, -6)], "head": [(X, -6)],
              "upperarm_r": [(X, 6), (Y, 4)], "lowerarm_r": [(X, -18)],
              "upperarm_l": [(X, 2), (Y, -6)], "lowerarm_l": [(X, -20)],
              "root": ([], (0.0, -0.040, -0.020))}),
        (48, {"spine": [(X, -2)], "chest": [(Z, 2)],
              "upperarm_r": [(X, -40), (Y, -10)], "lowerarm_r": [(X, -26)],
              "upperarm_l": [(X, -36), (Y, 8)], "lowerarm_l": [(X, -30)],
              "root": ([], (0.0, -0.010, -0.010))}),
        (60, {"spine": [(X, -8)], "chest": [(Z, 4)], "head": [(X, 4)],
              "upperarm_r": [(X, -70), (Y, -14)], "lowerarm_r": [(X, -30)],
              "upperarm_l": [(X, -62), (Y, 10)], "lowerarm_l": [(X, -36)],
              "thigh_l": [(X, -6)], "thigh_r": [(X, 8)],
              "root": ([], (0.0, 0.0, -0.020))}),
    ],
    # Mine: pickaxe strike loop with hip hinge + shoulder drive.
    "skill_mine": [
        (0, {"spine": [(X, 6)], "upperarm_r": [(X, -24), (Y, -10)],
             "lowerarm_r": [(X, -14)], "upperarm_l": [(X, -20), (Y, 8)],
             "lowerarm_l": [(X, -14)], "root": ([], (0.0, 0.0, 0.0))}),
        (10, {"spine": [(X, -10)], "head": [(X, 8)],
              "upperarm_r": [(X, -96), (Y, -12)], "lowerarm_r": [(X, -40)],
              "upperarm_l": [(X, -80), (Y, 10)], "lowerarm_l": [(X, -44)],
              "root": ([], (0.0, 0.0, 0.012))}),
        (18, {"spine": [(X, 16)], "chest": [(Z, 8)], "head": [(X, -10)],
              "upperarm_r": [(X, 22), (Y, 4)], "lowerarm_r": [(X, -6)],
              "upperarm_l": [(X, 14), (Y, -6)], "lowerarm_l": [(X, -10)],
              "thigh_r": [(X, -8)], "thigh_l": [(X, 10)],
              "root": ([], (0.0, -0.050, -0.030))}),
        (28, {"spine": [(X, 8)], "chest": [(Z, 4)],
              "upperarm_r": [(X, -6), (Y, -6)], "lowerarm_r": [(X, -16)],
              "upperarm_l": [(X, -4), (Y, 4)], "lowerarm_l": [(X, -18)],
              "root": ([], (0.0, -0.030, -0.015))}),
        (45, {"spine": [(X, 6)], "upperarm_r": [(X, -24), (Y, -10)],
              "lowerarm_r": [(X, -14)], "upperarm_l": [(X, -20), (Y, 8)],
              "lowerarm_l": [(X, -14)], "root": ([], (0.0, 0.0, 0.0))}),
    ],
    # Forage: kneel/gather motion - crouch, reach, gather, lift, rise.
    "skill_forage": [
        (0, {"spine": [(X, 2)], "upperarm_r": [(X, -8)], "upperarm_l": [(X, -8)],
             "root": ([], (0.0, 0.0, 0.0))}),
        (14, {"spine": [(X, 18)], "chest": [(X, 6)], "head": [(X, -14)],
              "thigh_l": [(X, -52)], "shin_l": [(X, 62)], "foot_l": [(X, -8)],
              "thigh_r": [(X, -46)], "shin_r": [(X, 58)], "foot_r": [(X, -10)],
              "upperarm_r": [(X, -40), (Y, -6)], "lowerarm_r": [(X, -20)],
              "upperarm_l": [(X, -34), (Y, 6)], "lowerarm_l": [(X, -24)],
              "root": ([], (0.0, -0.010, -0.340))}),
        (30, {"spine": [(X, 20)], "chest": [(X, 6)], "head": [(X, -16)],
              "thigh_l": [(X, -52)], "shin_l": [(X, 62)], "foot_l": [(X, -8)],
              "thigh_r": [(X, -46)], "shin_r": [(X, 58)], "foot_r": [(X, -10)],
              "upperarm_r": [(X, -52), (Y, -10)], "lowerarm_r": [(X, -8)],
              "hand_r": [(X, 12)],
              "upperarm_l": [(X, -46), (Y, 8)], "lowerarm_l": [(X, -12)],
              "hand_l": [(X, 10)],
              "root": ([], (0.0, -0.020, -0.340))}),
        (44, {"spine": [(X, 10)], "chest": [(X, 4)], "head": [(X, -6)],
              "thigh_l": [(X, -34)], "shin_l": [(X, 42)], "foot_l": [(X, -6)],
              "thigh_r": [(X, -30)], "shin_r": [(X, 38)], "foot_r": [(X, -8)],
              "upperarm_r": [(X, -70), (Y, -8)], "lowerarm_r": [(X, -50)],
              "hand_r": [(X, 40)],
              "upperarm_l": [(X, -66), (Y, 6)], "lowerarm_l": [(X, -52)],
              "hand_l": [(X, 38)],
              "root": ([], (0.0, -0.020, -0.220))}),
        (56, {"spine": [(X, 6)], "head": [(X, -3)],
              "thigh_l": [(X, -16)], "shin_l": [(X, 20)],
              "thigh_r": [(X, -14)], "shin_r": [(X, 18)],
              "upperarm_r": [(X, -50), (Y, -6)], "lowerarm_r": [(X, -36)],
              "upperarm_l": [(X, -46), (Y, 6)], "lowerarm_l": [(X, -38)],
              "root": ([], (0.0, -0.008, -0.100))}),
        (70, {"spine": [(X, 2)], "upperarm_r": [(X, -8)], "upperarm_l": [(X, -8)],
              "root": ([], (0.0, 0.0, 0.0))}),
    ],
    # Fish: cast (back-lift, forward flick) then a settled rod hold with sway.
    "skill_fish": [
        (0, {"spine": [(X, 4)], "chest": [(Z, -4)],
             "upperarm_r": [(X, -50), (Y, -8)], "lowerarm_r": [(X, -20)],
             "hand_r": [(X, -10)],
             "upperarm_l": [(X, -30), (Y, -12)], "lowerarm_l": [(X, -26)],
             "root": ([], (0.0, 0.0, 0.0))}),
        (16, {"spine": [(X, -4)], "head": [(X, 4)],
              "upperarm_r": [(X, -88), (Y, -4)], "lowerarm_r": [(X, -34)],
              "hand_r": [(X, -30)],
              "upperarm_l": [(X, -46), (Y, -14)], "lowerarm_l": [(X, -34)],
              "root": ([], (0.0, 0.0, 0.010))}),
        (30, {"spine": [(X, 10)], "chest": [(Z, 4)], "head": [(X, -6)],
              "upperarm_r": [(X, -34), (Y, -10)], "lowerarm_r": [(X, -8)],
              "hand_r": [(X, 18)],
              "upperarm_l": [(X, -24), (Y, -8)], "lowerarm_l": [(X, -16)],
              "root": ([], (0.0, -0.020, 0.0))}),
        (48, {"spine": [(X, 5)], "chest": [(Z, -3)],
              "upperarm_r": [(X, -48), (Y, -8)], "lowerarm_r": [(X, -18)],
              "hand_r": [(X, -8)],
              "upperarm_l": [(X, -30), (Y, -12)], "lowerarm_l": [(X, -24)],
              "root": ([], (0.0, 0.0, 0.004))}),
        (70, {"spine": [(X, 3)], "chest": [(Z, -2)],
              "upperarm_r": [(X, -52), (Y, -6)], "lowerarm_r": [(X, -22)],
              "hand_r": [(X, -12)],
              "upperarm_l": [(X, -32), (Y, -14)], "lowerarm_l": [(X, -26)],
              "root": ([], (0.0, 0.0, 0.006))}),
        (100, {"spine": [(X, 4)], "chest": [(Z, -4)],
               "upperarm_r": [(X, -50), (Y, -8)], "lowerarm_r": [(X, -20)],
               "hand_r": [(X, -10)],
               "upperarm_l": [(X, -30), (Y, -12)], "lowerarm_l": [(X, -26)],
               "root": ([], (0.0, 0.0, 0.0))}),
    ],
    # Craft: bench hammering loop - lean, raise, strike, recoil.
    "skill_craft": [
        (0, {"spine": [(X, 14)], "chest": [(X, 4)], "head": [(X, -8)],
             "upperarm_r": [(X, -50), (Y, -6)], "lowerarm_r": [(X, -46)],
             "hand_r": [(X, 30)],
             "upperarm_l": [(X, -58), (Y, -16)], "lowerarm_l": [(X, -30)],
             "hand_l": [(X, 20)],
             "thigh_l": [(X, -6)], "thigh_r": [(X, 4)],
             "root": ([], (0.0, -0.020, 0.0))}),
        (10, {"spine": [(X, 8)], "head": [(X, -4)],
              "upperarm_r": [(X, -96), (Y, -4)], "lowerarm_r": [(X, -60)],
              "hand_r": [(X, 44)],
              "root": ([], (0.0, -0.020, 0.008))}),
        (20, {"spine": [(X, 18)], "chest": [(X, 6)], "head": [(X, -12)],
              "upperarm_r": [(X, -38), (Y, -8)], "lowerarm_r": [(X, -18)],
              "hand_r": [(X, 8)],
              "root": ([], (0.0, -0.030, -0.010))}),
        (32, {"spine": [(X, 14)], "chest": [(X, 4)], "head": [(X, -8)],
              "upperarm_r": [(X, -54), (Y, -6)], "lowerarm_r": [(X, -40)],
              "hand_r": [(X, 28)],
              "root": ([], (0.0, -0.020, 0.0))}),
        (50, {"spine": [(X, 14)], "chest": [(X, 4)], "head": [(X, -8)],
              "upperarm_r": [(X, -50), (Y, -6)], "lowerarm_r": [(X, -46)],
              "hand_r": [(X, 30)],
              "upperarm_l": [(X, -58), (Y, -16)], "lowerarm_l": [(X, -30)],
              "hand_l": [(X, 20)],
              "thigh_l": [(X, -6)], "thigh_r": [(X, 4)],
              "root": ([], (0.0, -0.020, 0.0))}),
    ],
}
CLIP_NAMES = ("idle", "battle_idle", "walk", "attack", "cast", "hit", "chop", "mine", "fish", "downed", "dodge", "parry",
              "skill_woodcut", "skill_mine", "skill_forage", "skill_fish", "skill_craft")
# Clips that must loop seamlessly (frame 0 == last frame, asserted pre-export;
# mirrors char_kit.py LOOP_CHECK + the T0085 battle_idle stance loop).
LOOP_CHECK = {"idle", "battle_idle", "walk", "chop", "mine", "fish", "dodge", "parry",
              "skill_woodcut", "skill_mine", "skill_forage", "skill_fish", "skill_craft"}


# --- actions -----------------------------------------------------------------
def set_smooth(act):
    """Linear interpolation so limbs blend smoothly between keyframes."""
    try:
        curves = act.layers[0].strips[0].channelbag(act.slots[0]).fcurves
    except Exception:
        curves = act.fcurves
    for fc in curves:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"


def apply_pose(arm, pose):
    global _q_prev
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
        # Same-hemisphere (shortest-path) quaternions between consecutive keyframes
        prev_q = _q_prev.get(name)
        if prev_q is not None and prev_q.dot(q) < 0:
            q = -q
        _q_prev[name] = q.copy()
        pb.rotation_quaternion = q
        if loc:
            pb.location = inv @ Vector(loc)


def check_loop_frames(act, clip):
    """Loop clips must key an identical pose at frame 0 and the last frame
    (D140 / T0085) - asserted BEFORE the export."""
    if clip not in LOOP_CHECK:
        return
    try:
        curves = act.layers[0].strips[0].channelbag(act.slots[0]).fcurves
    except Exception:
        curves = act.fcurves
    for fc in curves:
        pts = fc.keyframe_points
        if len(pts) < 2:
            continue
        first = pts[0].co[1]
        last = pts[len(pts) - 1].co[1]
        assert abs(first - last) <= 1e-4, (
            "loop clip %s: frame 0 != last key on %s" % (clip, fc.data_path))


def build_actions(arm):
    arm.animation_data_create()

    global _q_prev
    _q_prev = {}

    for clip in CLIP_NAMES:
        keys = dense_keys(CLIPS[clip])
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
        set_smooth(act)
        check_loop_frames(act, clip)
        print("  clip %-6s %d keys  rot %d  loc %d" %
              (clip, len(keys), len(rot_bones), len(move_bones)))
    arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
        pb.location = Vector((0.0, 0.0, 0.0))


# --- main --------------------------------------------------------------------
PREVIEW_TINTS = {
    "skin": (0.85, 0.66, 0.50), "hair": (0.25, 0.20, 0.18), "cloak": (0.24, 0.30, 0.42),
    "armor": (0.62, 0.64, 0.70), "accent": (0.85, 0.70, 0.30), "blade": (0.80, 0.82, 0.86),
    "grip": (0.30, 0.22, 0.18), "guard": (0.70, 0.68, 0.60), "shield": (0.45, 0.50, 0.60),
}


def preview(arm):
    """Style-sheet aid (D89/E35): Cycles stills of the rig in a few clip poses.
    Opt-in only - set HERO_RIG_PREVIEW=1; the normal build never runs it."""
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = 16
    scn.cycles.use_denoising = False
    scn.render.resolution_x = 300
    scn.render.resolution_y = 400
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
    cam.ortho_scale = 2.35
    cam_obj = bpy.data.objects.new("Cam", cam)
    bpy.context.collection.objects.link(cam_obj)
    scn.camera = cam_obj
    poses = [("idle", 0, "rest"), ("walk", 0, "walk0"), ("walk", 8, "walk8"),
             ("attack", 5, "atk5"), ("attack", 11, "atk11"), ("cast", 14, "cast14"),
             ("hit", 3, "hit3")]

    def shoot(tag, yaw, clip, frame):
        look = Vector((math.sin(yaw), -math.cos(yaw), 0.22)).normalized()
        cam_obj.location = Vector((0.0, 0.0, 0.95)) + look * 4.0
        cam_obj.rotation_euler = (Vector((0.0, 0.0, 0.90)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
        act = bpy.data.actions[clip]
        arm.animation_data.action = act
        try:
            arm.animation_data.action_slot = act.slots[0]
        except Exception:
            pass
        scn.frame_set(frame)
        scn.render.filepath = os.path.join(HERE, "_preview_%s.png" % tag)
        bpy.ops.render.render(write_still=True)

    def only(keep):
        for n in IDENTITIES:
            bpy.data.objects[n].hide_render = (n != keep)

    # one still per identity piece (rest pose, 3/4 view) ...
    for keep in IDENTITIES:
        only(keep)
        shoot("id_" + keep[3:] + "_q34", 0.62, "idle", 0)
    # ... then the clip poses wearing the helm, front on
    only("id_helm")
    for clip, frame, tag in poses:
        shoot(tag + "_front", 0.0, clip, frame)
    shoot("atk11_q34", 0.62, "attack", 11)
    arm.animation_data.action = None


def report():
    """Read the GLB back and prove the contract the renderer loads (D125/D128)."""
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
    for name in ("id_hood", "weapon_sword", "shield_round"):
        for i, n in enumerate(nodes):
            if index.get(name) in (n.get("children") or []):
                print("  parent %-13s <- %s" % (name, n.get("name")))
    for a in anims:
        acc = js["accessors"][a["samplers"][0]["input"]]
        interp = sorted(set(s.get("interpolation") for s in a["samplers"]))
        print("  clip   %-6s ch %2d  keys %d  %.2f..%.2f s  %s" %
              (a["name"], len(a["channels"]), acc["count"],
               acc["min"][0], acc["max"][0], ",".join(interp)))
    assert len(skins) == 1 and len(skins[0]["joints"]) == 17, "one 17-bone skin"
    assert sorted(a["name"] for a in anims) == sorted(CLIP_NAMES), "named clips mismatch"
    for name in ("HeroRig", "HeroBody", "weapon_sword", "shield_round",
                 "wp_greatsword", "wp_staff", "wp_dagger", "wp_spear", "wp_bow",
                 "wp_warhammer", "wp_crossbow", "wp_wand",
                 "shield_kite", "shield_tower",
                 "hand_r", "hand_l", "head", "spine", "hip") + IDENTITIES:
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
    body = build_body().to_object(mats, arm=arm)
    bevel.soften(body, width=BEVEL_WIDTH, angle=BEVEL_ANGLE)   # T0101
    for name in IDENTITIES:
        build_identity(name).to_object(mats, arm=arm, bone="head",
                                       world=Matrix.Identity(4))
    build_sword().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_greatsword().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_staff().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_dagger().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_spear().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_bow().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_warhammer().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_crossbow().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_wand().to_object(mats, arm=arm, bone="hand_r", world=SWORD_REST)
    build_shield().to_object(mats, arm=arm, bone="hand_l", world=SHIELD_REST)
    build_shield_kite().to_object(mats, arm=arm, bone="hand_l", world=SHIELD_REST)
    build_shield_tower().to_object(mats, arm=arm, bone="hand_l", world=SHIELD_REST)
    build_actions(arm)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB, export_format="GLB", export_animation_mode="ACTIONS",
        export_force_sampling=False, export_optimize_animation_size=False,
        export_nla_strips=False, export_anim_slide_to_zero=True,
        export_morph=False, export_texcoords=False)
    report()
    if os.environ.get("HERO_RIG_PREVIEW") == "1":
        preview(arm)


if __name__ == "__main__":
    main()
