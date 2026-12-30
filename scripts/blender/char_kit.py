"""
scripts/blender/char_kit.py - T0115 - the modular character rigs (char_male + char_female).

Shared authoring kit for assets/models/char_male.glb / char_female.glb.
Scripted modelling only (D140). Run headless from the repo root:

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/char_male.py
  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/char_female.py

then embed for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/char_male.glb
  node scripts/convert-3d-model.js assets/models/char_female.glb

What it builds (T0115, bible 14):
  * armature `CharRig` - the SAME 17 bones as hero_rig (identical names +
    D128 sockets hand_r - hand_l - spine - head - hip), scaled per body
    profile. Rest pose = arms down, origin at the feet, 1 tile = 1 unit.
  * ONE skinned body mesh per gender (rigid weights -> the toy look, D126)
    wearing a default outfit. male: broader shoulders/chest, square jaw;
    female: slimmer waist, fuller hips, ~1.48 u tall.
  * the 6 identity pieces, bone-parented to `head` (D128) - existing
    heroIdentity / NPC_IDENTITY code keeps working unchanged.
  * the 7 weapon/shield meshes of hero_rig (weapon_sword, wp_staff,
    wp_greatsword, wp_dagger, wp_spear, wp_bow on hand_r; shield_round on
    hand_l) - Units.setGear / GEAR_MESHES keep working unchanged.
  * 6 toggleable eq_* gear slot nodes (T0076 naming): eq_head_helm,
    eq_chest_plate, eq_legs_greaves, eq_boots_plate, eq_hands_gauntlets,
    eq_cloak_cape - each node carries an `eq_slot` glTF extra so the
    T0077/T0082 wiring can toggle them by name.
  * 17 actions: idle - battle_idle - walk - attack - cast - hit - chop -
    mine - fish - downed - dodge - parry + skill_woodcut - skill_mine -
    skill_forage - skill_fish - skill_craft (F0006 life-skill loops;
    LINEAR tangents, loop clips frame 0 == last frame, 50 FPS). Future
    clips drop into CLIPS below without re-rigging.
  * materials = the renderer's 9 tint slots (skin, hair, cloak, armor,
    accent, blade, grip, guard, shield) so Units.heroTint / applyTint
    work unchanged (T0115 recommended pick - NOT npc_* outfit/trim).

finish() ALWAYS starts with bpy.ops.wm.read_factory_settings(use_empty=True)
- the factory-Cube export bug that blighted the npc_* models cannot recur.
"""

import math
import os
import sys

import bpy
import bmesh
from mathutils import Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")

if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bevel  # T0101 - 1-segment bevel + smooth normals

# T0101: 45 deg chamfers the 90-degree body box corners and leaves the
# 41.8-degree icosphere head facets alone.  1 tile = 1 unit -> 8 mm chamfer.
BEVEL_WIDTH = 0.008
BEVEL_ANGLE = 45.0

FPS = 50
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


def loft(rings, sides=14, cap_bottom=True, cap_top=True):
    """The v2 body primitive (char-models-upgrade, 2026-12-28): an organic
    elliptical ring loft stacked along +Z.

    `rings` is a list of (z, rx, ry, cx, cy), bottom -> top - each ring is an
    ellipse centred on (cx, cy) with radii (rx, ry) at height z.  Consecutive
    rings stitch into a quad band and the ends close with an n-gon cap, so
    every loft is its own closed island (Builder.to_object's normal recalc
    keeps the shells outward).  Stack enough rings per bone segment - with a
    mid-segment bulge ring for calves/forearms - and the tapered organic
    silhouette reads once bevel.soften(width=0) shade-smooths it."""
    verts = []
    rings_ix = []
    for (z, rx, ry, cx, cy) in rings:
        ring = []
        for i in range(sides):
            t = 2.0 * math.pi * i / sides
            ring.append(len(verts))
            verts.append((cx + rx * math.cos(t), cy + ry * math.sin(t), z))
        rings_ix.append(ring)
    faces = []
    for lo, hi in zip(rings_ix, rings_ix[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((lo[i], lo[j], hi[j], hi[i]))
    if cap_bottom:
        faces.append(tuple(reversed(rings_ix[0])))
    if cap_top:
        faces.append(tuple(rings_ix[-1]))
    return verts, faces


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


# sz scales every rest-space Z (height), sx scales the lateral bone/part
# centres (shoulder + hip widths).  The *_w multipliers slim the limb
# shells; the torso (hx, hy) pairs are authored per gender in final units.
MALE = {
    "sz": 1.00, "sx": 1.06, "head_sx": 1.03,
    "leg_w": 1.00, "arm_w": 1.00, "jaw": True, "capex": 0.003,
    "neck": (0.078, 0.072),
    "hip_bot": (0.158, 0.104), "hip_top": (0.170, 0.110),
    "belt_bot": (0.180, 0.118), "belt_top": (0.178, 0.116),
    "waist_bot": (0.166, 0.104), "waist_top": (0.190, 0.116),
    "chest_bot": (0.200, 0.122), "chest_top": (0.222, 0.130),
    "pauldron_bot": (0.108, 0.138), "pauldron_top": (0.086, 0.112),
    "cape_w": (0.170, 0.052, 0.198, 0.046),
}

FEMALE = {
    "sz": 0.955, "sx": 0.93, "head_sx": 0.93,
    "leg_w": 0.88, "arm_w": 0.88, "jaw": False, "capex": 0.016,
    "neck": (0.062, 0.058),
    "hip_bot": (0.162, 0.100), "hip_top": (0.128, 0.086),
    "belt_bot": (0.140, 0.094), "belt_top": (0.138, 0.092),
    "waist_bot": (0.132, 0.088), "waist_top": (0.156, 0.098),
    "chest_bot": (0.172, 0.106), "chest_top": (0.168, 0.100),
    "pauldron_bot": (0.094, 0.122), "pauldron_top": (0.076, 0.100),
    "cape_w": (0.152, 0.047, 0.176, 0.042),
}

PROFILES = {"char_male": MALE, "char_female": FEMALE}


# --- the armature (D128: 17 bones, sockets hand_r - hand_l - spine - head - hip)
def BONES(p):
    sz, sx = p["sz"], p["sx"]

    def q(x, y, z):
        return (x * sx, y, z * sz)

    return [
        # name,          head,                  tail,                    parent,        connected
        ("root",       (0.000, 0.000, 0.00),  q(0.000, 0.000, 0.16),  None,         False),
        ("hip",        q(0.000, 0.000, 0.76), q(0.000, 0.000, 0.88),  "root",       False),
        ("spine",      q(0.000, 0.000, 0.88), q(0.000, 0.000, 1.06),  "hip",        True),
        ("chest",      q(0.000, 0.000, 1.06), q(0.000, 0.000, 1.24),  "spine",      True),
        ("head",       q(0.000, 0.000, 1.24), q(0.000, 0.000, 1.55),  "chest",      True),
        ("upperarm_l", q(0.245, 0.000, 1.14), q(0.285, 0.000, 0.90),  "chest",      False),
        ("lowerarm_l", q(0.285, 0.000, 0.90), q(0.300, 0.000, 0.68),  "upperarm_l", True),
        ("hand_l",     q(0.300, 0.000, 0.68), q(0.310, 0.000, 0.58),  "lowerarm_l", True),
        ("upperarm_r", q(-0.245, 0.000, 1.14), q(-0.285, 0.000, 0.90), "chest",     False),
        ("lowerarm_r", q(-0.285, 0.000, 0.90), q(-0.300, 0.000, 0.68), "upperarm_r", True),
        ("hand_r",     q(-0.300, 0.000, 0.68), q(-0.310, 0.000, 0.58), "lowerarm_r", True),
        ("thigh_l",    q(0.105, 0.000, 0.74), q(0.105, 0.000, 0.40),  "hip",        False),
        ("shin_l",     q(0.105, 0.000, 0.40), q(0.105, 0.000, 0.10),  "thigh_l",    True),
        ("foot_l",     q(0.105, 0.000, 0.10), (0.105 * sx, -0.20, 0.04 * sz), "shin_l", True),
        ("thigh_r",    q(-0.105, 0.000, 0.74), q(-0.105, 0.000, 0.40), "hip",       False),
        ("shin_r",     q(-0.105, 0.000, 0.40), q(-0.105, 0.000, 0.10), "thigh_r",   True),
        ("foot_r",     q(-0.105, 0.000, 0.10), (-0.105 * sx, -0.20, 0.04 * sz), "shin_r", True),
    ]


def build_armature(p):
    ad = bpy.data.armatures.new("CharRig")
    arm = bpy.data.objects.new("CharRig", ad)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, head, tail, parent, connect in BONES(p):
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


def identity_matrix(p):
    """Hero-head-space -> this-body head-space: the hero head centre is
    (0, 0.005, 1.375); each body's head is `head_sx` times bigger/smaller
    about its own centre, so every id_* piece and the eq helm reposition
    AND rescale with the single bone-parented world matrix."""
    k = p["head_sx"]
    c = (0.0, 0.005, 1.375)
    n = (0.0, 0.005 * p["sz"], 1.375 * p["sz"])
    t = (n[0] - k * c[0], n[1] - k * c[1], n[2] - k * c[2])
    return Matrix.Translation(t) @ Matrix.Diagonal((k, k, k, 1.0))


def build_body(name, p):
    """The v2 gendered body (char-models-upgrade, 2026-12-28): organic
    elliptical `loft` shells replace the v1 box/taper primitives - tapered
    limbs with calf/forearm bulges, a curbed waist, a hem flare, a bust/pec
    shelf, collar + cuffs, a subdiv-3 head with nose and ears - while every
    ring stays INSIDE the v1 envelope so the eq_* armor shells and id_*
    headpieces still seat unchanged.  Same material story (cloak tunic +
    sleeves, armor trousers + bracers, grip boots, accent belt/collar/cuffs,
    skin hands/neck/head), same bone groups, and every part still overlaps
    its neighbour across the joints (rigid weights, D126)."""
    sz, sx = p["sz"], p["sx"]
    lw, aw = p["leg_w"], p["arm_w"]
    lx = 0.105 * sx   # leg centre x
    ax = 0.245 * sx   # shoulder / upper-arm centre x
    fx = 0.288 * sx   # forearm centre x
    hx = 0.302 * sx   # hand centre x

    def z(v):
        return v * sz

    b = Builder(name)
    # ---- legs: heel-to-toe boot, calf-with-bulge shin, tapered thigh --------
    for side, s in (("l", 1.0), ("r", -1.0)):
        legx = s * lx
        # boot: rings stacked along local +Z, rotated so +Z runs forward (-Y)
        # and local +Y stands up (R_x(90): (x,y,z) -> (x,-z,y)).
        foot = (Matrix.Translation((legx, 0.080, 0.0))
               @ Matrix.Rotation(math.radians(90.0), 4, "X"))
        b.add(loft([(0.000, 0.046, 0.050, 0.0, 0.052),
                    (0.055, 0.062 * lw, 0.056, 0.0, 0.058),
                    (0.150, 0.068 * lw, 0.054, 0.0, 0.058),
                    (0.240, 0.054 * lw, 0.042, 0.0, 0.050),
                    (0.290, 0.026, 0.024, 0.0, 0.042)], sides=14),
              "grip", "foot_" + side, foot)
        # boot shaft (grip) up to the knee line
        b.add(loft([(z(0.100), 0.074 * lw, 0.080 * lw, legx, 0.0),
                    (z(0.170), 0.072 * lw, 0.078 * lw, legx, 0.0),
                    (z(0.262), 0.066 * lw, 0.071 * lw, legx, 0.0)], sides=16),
              "grip", "shin_" + side)
        # trouser shin (armor): calf bulge -> knee
        b.add(loft([(z(0.255), 0.064 * lw, 0.070 * lw, legx, 0.0),
                    (z(0.330), 0.068 * lw, 0.076 * lw, legx, -0.004),
                    (z(0.420), 0.076 * lw, 0.082 * lw, legx, 0.0)], sides=16),
              "armor", "shin_" + side)
        # thigh (armor): knee -> hip, gently tapered
        b.add(loft([(z(0.415), 0.072 * lw, 0.076 * lw, legx, 0.0),
                    (z(0.520), 0.086 * lw, 0.092 * lw, legx, 0.0),
                    (z(0.640), 0.094 * lw, 0.098 * lw, legx, 0.0),
                    (z(0.780), 0.097 * lw, 0.101 * lw, legx, 0.0)], sides=16),
              "armor", "thigh_" + side)

    # ---- arms: deltoid sleeve cap, sleeve + cuff, bracer, mitt + thumb ------
    for side, s in (("l", 1.0), ("r", -1.0)):
        armx = s * ax
        fortx = s * fx
        handx = s * hx
        # deltoid (cloak) rounding the shoulder into the sleeve
        b.add(loft([(z(0.985), 0.060 * aw, 0.064 * aw, armx, 0.0),
                    (z(1.070), 0.073 * aw, 0.079 * aw, armx, 0.0),
                    (z(1.160), 0.057 * aw, 0.063 * aw, armx, 0.0)], sides=16),
              "cloak", "upperarm_" + side)
        # sleeve (cloak) with a slight elbow overlap
        b.add(loft([(z(0.895), 0.056 * aw, 0.056 * aw, armx, 0.0),
                    (z(0.960), 0.060 * aw, 0.060 * aw, armx, 0.0),
                    (z(1.120), 0.065 * aw, 0.069 * aw, armx, 0.0)], sides=16),
              "cloak", "upperarm_" + side)
        # cuff band (accent)
        b.add(loft([(z(0.893), 0.065 * aw, 0.065 * aw, armx, 0.0),
                    (z(0.930), 0.065 * aw, 0.065 * aw, armx, 0.0)], sides=16),
              "accent", "upperarm_" + side)
        # bracer (armor): wrist -> elbow
        b.add(loft([(z(0.590), 0.046 * aw, 0.048 * aw, fortx, 0.0),
                    (z(0.700), 0.053 * aw, 0.055 * aw, fortx, 0.0),
                    (z(0.820), 0.059 * aw, 0.061 * aw, fortx, 0.0),
                    (z(0.935), 0.061 * aw, 0.061 * aw, fortx, 0.0)], sides=16),
              "armor", "lowerarm_" + side)
        # hand (skin): rounded mitt, palm turned slightly forward
        b.add(loft([(z(0.560), 0.042 * aw, 0.044 * aw, handx, 0.0),
                    (z(0.620), 0.048 * aw, 0.050 * aw, handx, 0.0),
                    (z(0.705), 0.044 * aw, 0.046 * aw, handx, 0.006)], sides=14),
              "skin", "hand_" + side)
        # thumb (skin): a small cone pointing forward-inward
        thumb = (Matrix.Translation((handx - s * 0.040 * aw, -0.012, z(0.650)))
                 @ Matrix.Rotation(math.radians(-s * 22.0), 4, "Z")
                 @ Matrix.Rotation(math.radians(90.0), 4, "X"))
        b.add(prism(0.020, 0.006, 0.0, 0.072, 5), "skin", "hand_" + side, thumb)

    # ---- torso: hem-flare skirt, belt + buckle, waisted tunic, chest shelf --
    # tunic skirt over the hips (cloak) with a hem flare below the v1 start
    b.add(loft([(z(0.660), p["hip_bot"][0] + 0.014, p["hip_bot"][1] + 0.010, 0.0, 0.0),
                (z(0.760), p["hip_bot"][0] + 0.010, p["hip_bot"][1] + 0.008, 0.0, 0.0),
                (z(0.880), p["hip_top"][0] + 0.006, p["hip_top"][1] + 0.006, 0.0, 0.0),
                (z(0.930), p["belt_bot"][0] + 0.006, p["belt_bot"][1] + 0.006, 0.0, 0.0)], sides=20),
          "cloak", "hip")
    # belt band (accent) + buckle (armor)
    b.add(loft([(z(0.865), p["belt_bot"][0] + 0.012, p["belt_bot"][1] + 0.010, 0.0, 0.0),
                (z(0.930), p["belt_top"][0] + 0.012, p["belt_top"][1] + 0.010, 0.0, 0.0)], sides=20),
          "accent", "hip")
    b.add(box(-0.030, 0.030, -(p["belt_bot"][1] + 0.018), -(p["belt_bot"][1] - 0.012),
              z(0.872), z(0.922)), "armor", "hip")
    # waist (cloak, spine group) with the small-of-the-back curve
    b.add(loft([(z(0.905), p["waist_bot"][0], p["waist_bot"][1], 0.0, 0.0),
                (z(0.990), (p["waist_bot"][0] + p["waist_top"][0]) * 0.5 - 0.006,
                 (p["waist_bot"][1] + p["waist_top"][1]) * 0.5 - 0.006, 0.0, 0.0),
                (z(1.085), p["waist_top"][0], p["waist_top"][1], 0.0, 0.0)], sides=20),
          "cloak", "spine")
    # chest (cloak, chest group)
    b.add(loft([(z(1.060), p["chest_bot"][0] * 0.96, p["chest_bot"][1] * 0.96, 0.0, 0.0),
                (z(1.150), (p["chest_bot"][0] + p["chest_top"][0]) * 0.51,
                 (p["chest_bot"][1] + p["chest_top"][1]) * 0.51, 0.0, 0.0),
                (z(1.240), p["chest_top"][0] * 0.99, p["chest_top"][1] * 0.99, 0.0, 0.0)], sides=20),
          "cloak", "chest")
    # bust / pec shelf (cloak) hugging the chest front - the female `capex`
    # deepens it, the male stays a subtle pec line
    lift = 1.0 + p["capex"] * 6.0
    b.add(loft([(z(1.055), p["chest_bot"][0] * 0.78, 0.046 * lift, 0.0,
                 -(p["chest_bot"][1] - 0.022)),
                (z(1.130), p["chest_bot"][0] * 0.72, 0.042 * lift, 0.0,
                 -(p["chest_bot"][1] - 0.018)),
                (z(1.190), p["chest_bot"][0] * 0.60, 0.028 * lift, 0.0,
                 -(p["chest_bot"][1] - 0.034))], sides=16),
          "cloak", "chest")
    # shoulder yoke (cloak) rounding the trapezius line into the neck
    b.add(loft([(z(1.235), p["chest_top"][0] * 0.92, p["chest_top"][1] * 0.92, 0.0, 0.0),
                (z(1.272), p["chest_top"][0] * 0.70, p["chest_top"][1] * 0.70, 0.0, 0.0),
                (z(1.295), p["neck"][0] * 1.5, p["neck"][1] * 1.5, 0.0, 0.0)], sides=20),
          "cloak", "chest")
    # collar (accent) + neck (skin)
    b.add(loft([(z(1.205), p["neck"][0] + 0.026, p["neck"][1] + 0.024, 0.0, 0.0),
                (z(1.268), p["neck"][0] + 0.022, p["neck"][1] + 0.020, 0.0, 0.0)], sides=16),
          "accent", "chest")
    b.add(loft([(z(1.195), p["neck"][0] + 0.004, p["neck"][1] + 0.004, 0.0, 0.0),
                (z(1.300), p["neck"][0], p["neck"][1], 0.0, 0.004)], sides=14),
          "skin", "chest")

    # ---- head (skin): smooth subdiv-3 skull, male jaw widen, nose + ears ----
    hv, hf = ball(0.175, 3)
    if p["jaw"]:
        out = []
        for (vx, vy, vz) in hv:
            out.append((vx * 1.10, vy, vz) if vz < -0.02 else (vx, vy, vz))
        hv = out
    hm = (Matrix.Translation((0.0, 0.005 * sz, 1.375 * sz))
          @ Matrix.Diagonal((p["head_sx"], 0.96 * p["head_sx"], 1.02 * p["head_sx"], 1.0)))
    b.add((hv, hf), "skin", "head", hm)
    nose = (hm @ Matrix.Translation((0.0, -0.148, -0.028))
            @ Matrix.Rotation(math.radians(90.0), 4, "X"))
    b.add(prism(0.032, 0.004, 0.0, 0.052, 5), "skin", "head", nose)
    for s2 in (1.0, -1.0):
        ear = (hm @ Matrix.Translation((s2 * 0.158, 0.008, -0.012))
               @ Matrix.Rotation(math.radians(s2 * 90.0), 4, "Y"))
        b.add(prism(0.026, 0.006, 0.0, 0.040, 4), "skin", "head", ear)
    return b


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
    """One identity piece, built in hero head rest coordinates.  It is
    bone-parented to `head` with the body's identity_matrix as its world
    matrix, so it rides the skull AND rescales with the profile."""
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


def build_greatsword():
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
    b = Builder("wp_dagger")
    b.add(prism(0.024, 0.024, -0.100, 0.100, 6), "grip")
    b.add(box(-0.038, 0.038, -0.040, 0.040, -0.120, -0.100), "guard")
    b.add(taper(0.0, 0.0, -0.100, 0.260, (0.050, 0.016), (0.020, 0.008)), "blade")
    b.add(box(-0.066, -0.038, -0.016, 0.016, -0.116, -0.104), "guard")              # left quillon
    b.add(box(0.038, 0.066, -0.016, 0.016, -0.116, -0.104), "guard")                # right quillon
    b.add(prism(0.022, 0.000, -0.158, -0.120, 6), "guard")                          # pommel cap
    b.add(box(-0.006, 0.006, 0.016, 0.022, -0.090, 0.220), "blade")                  # raised midrib
    return b


def build_spear():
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


# --- F0014: weapon-family variants (wp_warhammer / wp_crossbow / wp_wand) ---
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


def weapon_rests(p):
    """SWORD_REST / SHIELD_REST re-anchored on this body's hand bones (the
    hero rests sit at (-0.300, -0.060, 0.605) / (0.335, -0.075, 0.640) around
    the hero hand heads; here the same offsets ride the scaled sockets)."""
    sx, sz = p["sx"], p["sz"]
    hand_r = (-0.300 * sx, 0.68 * sz)
    hand_l = (0.300 * sx, 0.68 * sz)
    sword = (Matrix.Translation((hand_r[0], -0.060, hand_r[1] - 0.075))
             @ Matrix.Rotation(math.radians(-20.0), 4, "X")
             @ Matrix.Rotation(math.radians(-28.0), 4, "Y"))
    shield = (Matrix.Translation((hand_l[0], -0.075, hand_l[1] - 0.04))
              @ Matrix.Rotation(math.radians(-6.0), 4, "Z"))
    return sword, shield


# One base piece per T0076 slot ships with T0115 (eq_head_helm,
# eq_chest_plate, eq_legs_greaves, eq_boots_plate, eq_hands_gauntlets,
# eq_cloak_cape).  The cloth/leather tier variants are T0082's, authored as
# additional eq_* nodes on this same pair.  Skinned pieces ride the same
# bones as the body parts they cover; the helm is bone-parented to `head`.
def build_eq_helm():
    """Great-helm shell in hero head coordinates (rescales via identity_matrix)."""
    b = Builder("eq_head_helm")
    b.add(taper(0.0, 0.005, 1.430, 1.620, (0.205, 0.205), (0.142, 0.142)), "armor")
    b.add(box(-0.210, 0.210, -0.212, 0.212, 1.385, 1.450), "armor")           # brow band
    b.add(box(-0.200, 0.200, 0.150, 0.235, 1.150, 1.430), "armor")           # nape
    b.add(box(0.150, 0.205, -0.185, 0.150, 1.220, 1.430), "armor")           # cheek l
    b.add(box(-0.205, -0.150, -0.185, 0.150, 1.220, 1.430), "armor")         # cheek r
    b.add(box(-0.032, 0.032, -0.215, -0.172, 1.260, 1.460), "accent")        # nose guard
    b.add(box(-0.018, 0.018, -0.130, 0.130, 1.600, 1.660), "accent")         # crest
    return b


def build_eq_chest(p):
    sz = p["sz"]
    cw0, cd0 = p["chest_bot"]
    cw1, cd1 = p["chest_top"]
    bw0, bd0 = p["belt_bot"]
    n0, n1 = p["neck"]
    ax = 0.245 * p["sx"]

    def z(v):
        return v * sz

    b = Builder("eq_chest_plate")
    b.add(taper(0.0, 0.0, z(1.050), z(1.240),
                (cw0 + 0.016, cd0 + 0.010), (cw1 + 0.020, cd1 + 0.012)), "armor", "chest")
    b.add(taper(0.0, 0.0, z(0.860), z(1.055),
                (bw0 + 0.014, bd0 + 0.008), (cw0 + 0.014, cd0 + 0.008)), "armor", "spine")
    b.add(taper(0.0, 0.0, z(1.235), z(1.300),
                (n0 + 0.026, n1 + 0.024), (n0 + 0.022, n1 + 0.020)), "armor", "chest")
    for side, s in (("l", 1.0), ("r", -1.0)):
        b.add(taper(s * ax * 0.88, 0.0, z(1.095), z(1.255),
                    p["pauldron_bot"], p["pauldron_top"]), "armor", "upperarm_" + side)
    front = cd0 + 0.010
    b.add(box(-(cw1 + 0.018), cw1 + 0.018, -(front + 0.008), -(front - 0.040),
              z(1.070), z(1.230)), "accent", "chest")                        # trim stripe
    return b


def build_eq_legs(p):
    sz, lw = p["sz"], p["leg_w"]
    lx = 0.105 * p["sx"]

    def z(v):
        return v * sz

    b = Builder("eq_legs_greaves")
    for side, s in (("l", 1.0), ("r", -1.0)):
        b.add(taper(s * lx, 0.0, z(0.480), z(0.750),
                    (0.092 * lw + 0.012, 0.098 * lw + 0.012),
                    (0.104 * lw + 0.012, 0.108 * lw + 0.012)), "armor", "thigh_" + side)
        b.add(taper(s * lx, -0.010, z(0.400), z(0.480),
                    (0.062 * lw + 0.012, 0.064 * lw + 0.012),
                    (0.058 * lw + 0.012, 0.058 * lw + 0.012)), "armor", "shin_" + side)
        b.add(taper(s * lx, 0.0, z(0.150), z(0.405),
                    (0.060 * lw + 0.012, 0.066 * lw + 0.012),
                    (0.072 * lw + 0.012, 0.076 * lw + 0.012)), "armor", "shin_" + side)
    return b


def build_eq_boots(p):
    sz, lw = p["sz"], p["leg_w"]
    lx = 0.105 * p["sx"]

    def z(v):
        return v * sz

    b = Builder("eq_boots_plate")
    for side, s in (("l", 1.0), ("r", -1.0)):
        b.add(box(s * lx - 0.082 * lw - 0.010, s * lx + 0.082 * lw + 0.010,
                  -0.225, 0.070, 0.0, z(0.118)), "armor", "foot_" + side)
        b.add(taper(s * lx, 0.0, z(0.118), z(0.245),
                    (0.076 * lw + 0.012, 0.082 * lw + 0.012),
                    (0.070 * lw + 0.012, 0.074 * lw + 0.012)), "armor", "shin_" + side)
    return b


def build_eq_hands(p):
    sz, aw = p["sz"], p["arm_w"]
    hx = 0.302 * p["sx"]
    fx = 0.288 * p["sx"]

    def z(v):
        return v * sz

    b = Builder("eq_hands_gauntlets")
    for side, s in (("l", 1.0), ("r", -1.0)):
        b.add(box(s * hx - 0.054 * aw - 0.008, s * hx + 0.054 * aw + 0.008,
                  -0.052 * aw - 0.006, 0.052 * aw + 0.006,
                  z(0.552), z(0.640)), "armor", "hand_" + side)
        b.add(taper(s * fx, 0.0, z(0.640), z(0.760),
                    (0.058 * aw + 0.010, 0.058 * aw + 0.010),
                    (0.060 * aw + 0.010, 0.060 * aw + 0.010)), "armor", "lowerarm_" + side)
    return b


def build_eq_cloak(p):
    sz = p["sz"]
    cw = p["cape_w"]

    def z(v):
        return v * sz

    b = Builder("eq_cloak_cape")
    b.add(taper(0.0, 0.250, z(0.580), z(1.255), (cw[0], cw[1]), (cw[2], cw[3])),
          "cloak", "spine")
    b.add(box(-0.075, 0.075, -0.150, -0.095, z(1.190), z(1.242)), "accent", "chest")
    return b


# --- T0082 armor tiers: Cloth / Leather / Plate x T1..T3 x 6 slots ----------
# Each tier node is named eq_<slot>_<class>_t<n> and carries the same
# `eq_slot` glTF extra as the base eq_* nodes, so the T0077 setEquipment wiring
# can toggle them by exact mesh name.  Every shell sits in the same v1/v2 body
# envelope as the base eq_* pieces (male + female dims come from the profile),
# and each node lands around 24-96 tris so the whole model stays under the
# report() 8,000-tri ceiling (base model 4,126 + ~3.1 k tier tris).
ARMOR_CLASSES = ("cloth", "leather", "plate")
ARMOR_TIERS = (1, 2, 3)
ARMOR_SLOTS = ("head", "chest", "legs", "boots", "hands", "cloak")


# Primary / trim material per class - the existing 9 tint slots only (no new
# slots, Units.heroTint keeps working): cloth -> cloak robe + accent trim,
# leather -> grip cured hide + armor studs, plate -> armor steel + accent trim.
CLASS_MAT = {"cloth": ("cloak", "accent"),
             "leather": ("grip", "armor"),
             "plate": ("armor", "accent")}


def tier_node_names():
    out = []
    for slot in ARMOR_SLOTS:
        for cls in ARMOR_CLASSES:
            for t in ARMOR_TIERS:
                out.append("eq_%s_%s_t%d" % (slot, cls, t))
    return tuple(out)


TIER_NODES = tier_node_names()


def build_eq_head_tier(cls, t):
    """eq_head_<class>_t<n> - hero head space, bone-parented to `head` with
    identity_matrix (rescales with the profile like eq_head_helm).  Cloth =
    hoods / pointed mage hats; leather = ranger cowl-hoods; plate = helms."""
    pri, trim = CLASS_MAT[cls]
    b = Builder("eq_head_%s_t%d" % (cls, t))
    if cls == "cloth":
        if t == 1:      # Linen: soft cap + short hood tail
            b.add(taper(0.0, 0.005, 1.435, 1.575, (0.198, 0.200), (0.152, 0.154)), pri)
            b.add(prism(0.152, 0.0, 1.575, 1.705, 6), pri)
            b.add(box(-0.100, 0.100, 0.150, 0.238, 1.270, 1.440), pri)
        elif t == 2:    # Runed Silk: pointed mage hat + brim + rune band
            b.add(taper(0.0, 0.005, 1.430, 1.560, (0.200, 0.202), (0.148, 0.150)), pri)
            tipm = (Matrix.Translation((0.0, 0.005, 1.560))
                    @ Matrix.Rotation(math.radians(16.0), 4, "X"))
            b.add(prism(0.148, 0.0, 0.0, 0.330, 6), pri, None, tipm)
            b.add(prism(0.292, 0.292, 0.0, 0.030, 8), pri, None,
                  Matrix.Translation((0.0, 0.005, 1.500)))
            b.add(taper(0.0, 0.005, 1.522, 1.558, (0.206, 0.208), (0.200, 0.202)), trim)
        else:           # Voidweave: hooded crown + side drapes + twin spikes
            b.add(taper(0.0, 0.005, 1.430, 1.560, (0.200, 0.202), (0.154, 0.156)), pri)
            tipm = (Matrix.Translation((0.0, 0.005, 1.560))
                    @ Matrix.Rotation(math.radians(18.0), 4, "X"))
            b.add(prism(0.154, 0.0, 0.0, 0.400, 6), pri, None, tipm)
            b.add(box(0.150, 0.245, 0.080, 0.215, 1.180, 1.520), pri)
            b.add(box(-0.245, -0.150, 0.080, 0.215, 1.180, 1.520), pri)
            b.add(taper(0.0, 0.005, 1.470, 1.505, (0.210, 0.212), (0.204, 0.206)), trim)
            for s in (1.0, -1.0):
                b.add(prism(0.030, 0.0, 0.0, 0.170, 4), trim, None,
                      Matrix.Translation((s * 0.150, 0.060, 1.560)))
    elif cls == "leather":
        if t == 1:      # Rawhide cowl
            b.add(taper(0.0, 0.005, 1.430, 1.570, (0.200, 0.202), (0.150, 0.152)), pri)
            b.add(box(-0.110, 0.110, 0.150, 0.240, 1.250, 1.440), pri)
            b.add(box(-0.196, 0.196, -0.212, -0.160, 1.450, 1.520), pri)
        elif t == 2:    # Studded hood + cowl collar
            b.add(taper(0.0, 0.005, 1.430, 1.570, (0.202, 0.204), (0.152, 0.154)), pri)
            b.add(box(-0.130, 0.130, 0.150, 0.245, 1.210, 1.440), pri)
            b.add(box(-0.200, 0.200, -0.214, -0.160, 1.450, 1.525), pri)
            b.add(taper(0.0, 0.020, 1.180, 1.300, (0.215, 0.150), (0.190, 0.140)), trim)
        else:           # Shadowhide hood + pointed tail + cowl collar
            b.add(taper(0.0, 0.005, 1.430, 1.575, (0.204, 0.206), (0.150, 0.152)), pri)
            b.add(box(-0.140, 0.140, 0.150, 0.250, 1.170, 1.440), pri)
            tailm = (Matrix.Translation((0.0, 0.200, 1.180))
                     @ Matrix.Rotation(math.radians(180.0), 4, "X"))
            b.add(prism(0.110, 0.0, 0.0, 0.230, 5), pri, None, tailm)
            b.add(taper(0.0, 0.020, 1.200, 1.320, (0.210, 0.150), (0.180, 0.132)), trim)
    else:               # plate
        if t == 1:      # Bronze open helm
            b.add(taper(0.0, 0.005, 1.425, 1.600, (0.202, 0.202), (0.142, 0.142)), pri)
            b.add(box(-0.206, 0.206, -0.208, 0.208, 1.385, 1.448), pri)
            b.add(box(-0.196, 0.196, 0.150, 0.230, 1.180, 1.432), pri)
            b.add(box(-0.030, 0.030, -0.214, -0.172, 1.270, 1.452), trim)
        elif t == 2:    # Iron horned helm
            b.add(taper(0.0, 0.005, 1.425, 1.600, (0.204, 0.204), (0.144, 0.144)), pri)
            b.add(box(-0.208, 0.208, -0.210, 0.210, 1.385, 1.450), pri)
            b.add(box(-0.198, 0.198, 0.150, 0.232, 1.180, 1.432), pri)
            for s in (1.0, -1.0):
                hm = (Matrix.Translation((s * 0.160, 0.020, 1.480))
                      @ Matrix.Rotation(math.radians(s * 58.0), 4, "Y")
                      @ Matrix.Rotation(math.radians(-12.0), 4, "X"))
                b.add(prism(0.050, 0.0, 0.0, 0.250, 5), trim, None, hm)
            b.add(box(-0.020, 0.020, -0.130, 0.130, 1.596, 1.656), trim)
        else:           # Steel great-helm + cheeks + nose guard + crest
            b.add(taper(0.0, 0.005, 1.420, 1.610, (0.206, 0.206), (0.146, 0.146)), pri)
            b.add(box(-0.212, 0.212, -0.214, 0.214, 1.382, 1.452), pri)
            b.add(box(-0.202, 0.202, 0.150, 0.236, 1.150, 1.432), pri)
            b.add(box(0.152, 0.208, -0.190, 0.150, 1.215, 1.432), pri)
            b.add(box(-0.208, -0.152, -0.190, 0.150, 1.215, 1.432), pri)
            b.add(box(-0.032, 0.032, -0.218, -0.174, 1.255, 1.462), trim)
            b.add(box(-0.018, 0.018, -0.130, 0.130, 1.606, 1.672), trim)
    # F0004 look pass: accent trim + stud + gem detail per class/tier.
    if cls == "cloth":
        if t == 1:      # hat band + chin stitch
            b.add(taper(0.0, 0.005, 1.430, 1.470, (0.204, 0.206), (0.198, 0.200)), trim)
            b.add(box(-0.130, 0.130, 0.200, 0.228, 1.240, 1.272), trim)
        elif t == 2:    # brim edge + front gem
            b.add(taper(0.0, 0.005, 1.486, 1.512, (0.290, 0.292), (0.282, 0.284)), trim)
            b.add(box(-0.030, 0.030, -0.292, -0.258, 1.490, 1.530), trim)
        else:           # twin spike gems + hood hem
            b.add(taper(0.0, 0.005, 1.430, 1.464, (0.216, 0.218), (0.208, 0.210)), trim)
            b.add(box(-0.172, -0.128, 0.076, 0.219, 1.182, 1.214), trim)
            b.add(box(0.128, 0.172, 0.076, 0.219, 1.182, 1.214), trim)
    elif cls == "leather":
        if t == 1:      # chin strap
            b.add(box(-0.150, 0.150, 0.182, 0.212, 1.190, 1.238), trim)
        elif t == 2:    # brim stud row
            for s in (-1.0, 1.0):
                b.add(prism(0.016, 0.016, 1.464, 1.504, 4), trim, None,
                      Matrix.Translation((s * 0.130, -0.188, 0.0)))
        else:           # tail tip band + collar stud
            b.add(box(-0.060, 0.060, 0.160, 0.196, 1.196, 1.236), trim)
            b.add(box(-0.024, 0.024, 0.196, 0.230, 1.216, 1.248), trim)
    else:
        if t == 1:      # brow rivets
            for s in (-1.0, 1.0):
                b.add(prism(0.016, 0.016, 1.430, 1.470, 4), trim, None,
                      Matrix.Translation((s * 0.120, -0.196, 0.0)))
        elif t == 2:    # nose bar
            b.add(box(-0.018, 0.018, -0.216, -0.178, 1.180, 1.320), trim)
        else:           # crest fin
            b.add(taper(0.0, 0.000, 1.650, 1.780, (0.010, 0.020), (0.004, 0.012)), trim)
    return b

def build_eq_chest_tier(cls, t, p):
    """eq_chest_<class>_t<n> - breastplate / jerkin / robe torso shells over the
    v2 loft chest (chest + spine + upperarm_* groups, same envelope as
    eq_chest_plate).  Tiers add mantles, studs, pauldron plates, trim."""
    sz = p["sz"]
    cw0, cd0 = p["chest_bot"]
    cw1, cd1 = p["chest_top"]
    bw0, bd0 = p["belt_bot"]
    n0, n1 = p["neck"]
    ax = 0.245 * p["sx"]
    pri, trim = CLASS_MAT[cls]

    def z(v):
        return v * sz

    thick = {"cloth": 0.010, "leather": 0.014, "plate": 0.017}[cls] + 0.003 * (t - 1)
    dep = thick * 0.68
    front = cd0 + dep
    b = Builder("eq_chest_%s_t%d" % (cls, t))
    b.add(taper(0.0, 0.0, z(1.050), z(1.240),
                (cw0 + thick, cd0 + dep), (cw1 + thick, cd1 + dep)), pri, "chest")
    b.add(taper(0.0, 0.0, z(0.860), z(1.055),
                (bw0 + thick, bd0 + dep * 0.8), (cw0 + thick * 0.8, cd0 + dep * 0.8)),
          pri, "spine")
    if cls == "cloth":
        b.add(taper(0.0, 0.0, z(1.235), z(1.305),
                    (n0 + 0.030, n1 + 0.028), (n0 + 0.026, n1 + 0.024)),
              trim if t > 1 else pri, "chest")
        if t == 1:      # Linen: plain sash over the belt line
            b.add(taper(0.0, 0.0, z(0.862), z(0.940),
                        (bw0 + thick + 0.006, bd0 + dep + 0.004),
                        (bw0 + thick + 0.006, bd0 + dep + 0.004)), trim, "hip")
        else:           # shoulder mantle + front trim panel (t2/t3)
            for side, s in (("l", 1.0), ("r", -1.0)):
                b.add(taper(s * ax * 0.86, 0.0, z(1.070), z(1.258),
                            (p["pauldron_bot"][0] * 0.94, p["pauldron_bot"][1] * 0.94),
                            (p["pauldron_top"][0] * 0.94, p["pauldron_top"][1] * 0.94)),
                      pri, "upperarm_" + side)
            b.add(box(-(cw1 + thick) * 0.45, (cw1 + thick) * 0.45,
                      -(front + 0.008), -(front - 0.036), z(1.070), z(1.230)),
                  trim, "chest")
            if t == 3:  # tall rune mantle collar
                b.add(taper(0.0, 0.010, z(1.240), z(1.345),
                            (n0 + 0.040, n1 + 0.038), (n0 + 0.052, n1 + 0.048)),
                      trim, "chest")
    elif cls == "leather":
        b.add(taper(0.0, 0.0, z(1.235), z(1.295),
                    (n0 + 0.026, n1 + 0.024), (n0 + 0.022, n1 + 0.020)), pri, "chest")
        if t >= 2:      # studded shoulder caps + chest strap
            for side, s in (("l", 1.0), ("r", -1.0)):
                b.add(taper(s * ax * 0.86, 0.0, z(1.100), z(1.250),
                            (p["pauldron_bot"][0] * 0.72, p["pauldron_bot"][1] * 0.72),
                            (p["pauldron_top"][0] * 0.72, p["pauldron_top"][1] * 0.72)),
                      trim, "upperarm_" + side)
            b.add(box(-(cw1 + thick) * 0.72, (cw1 + thick) * 0.72,
                      -(front + 0.008), -(front - 0.030), z(1.100), z(1.190)),
                  trim, "chest")
            if t == 3:  # cross strap + buckle
                b.add(box(-0.036, 0.036, -(front + 0.010), -(front - 0.028),
                          z(1.060), z(1.232)), trim, "chest")
                b.add(box(-0.052, 0.052, -(front + 0.014), -(front - 0.022),
                          z(1.140), z(1.186)), pri, "chest")
    else:               # plate
        b.add(taper(0.0, 0.0, z(1.235), z(1.300),
                    (n0 + 0.028, n1 + 0.026), (n0 + 0.024, n1 + 0.022)), pri, "chest")
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(taper(s * ax * 0.88, 0.0, z(1.095), z(1.255),
                        p["pauldron_bot"], p["pauldron_top"]), pri, "upperarm_" + side)
            if t == 3:  # upper pauldron plates
                b.add(taper(s * ax * 0.78, 0.0, z(1.235), z(1.315),
                            (p["pauldron_top"][0] * 0.92, p["pauldron_top"][1] * 0.92),
                            (p["pauldron_top"][0] * 0.62, p["pauldron_top"][1] * 0.62)),
                      trim, "upperarm_" + side)
        if t >= 2:      # trim stripe across the breastplate
            b.add(box(-(cw1 + thick) * 0.9, (cw1 + thick) * 0.9,
                      -(front + 0.008), -(front - 0.040), z(1.070), z(1.230)),
                  trim, "chest")
    # F0004 look pass: accent trim + stud + gorget detail per class/tier.
    if cls == "cloth":
        b.add(box(-0.030, 0.030, -(front + 0.010), -(front - 0.028),
                  z(0.900), z(0.942)), trim, "spine")            # belt buckle
        if t >= 2:
            b.add(box(-0.075, 0.075, -(front + 0.006), -(front - 0.014),
                      z(1.130), z(1.170)), trim, "chest")       # chest rune
    elif cls == "leather":
        b.add(box(-0.120, 0.120, -(front + 0.008), -(front - 0.024),
                  z(1.150), z(1.208)), trim, "chest")           # harness strap
        if t >= 2:
            for side, s in (("l", 1.0), ("r", -1.0)):
                b.add(taper(s * ax * 0.70, 0.0, z(1.060), z(1.110),
                            (0.030, 0.022), (0.026, 0.018)), trim, "upperarm_" + side)  # shoulder stud
    else:
        b.add(taper(0.0, 0.0, z(1.240), z(1.300),
                    (n0 + 0.034, n1 + 0.030), (n0 + 0.032, n1 + 0.028)), trim, "chest")  # gorget collar
        if t >= 2:
            b.add(box(-(cw1 + thick) * 0.5, (cw1 + thick) * 0.5,
                      -(front + 0.008), -(front - 0.030), z(1.070), z(1.120)), trim, "chest")  # chest emboss
    return b


def build_eq_legs_tier(cls, t, p):
    """eq_legs_<class>_t<n> - Cloth = rigid robe skirt (hip group loft, hem at
    knee height so the walk swing stays inside the cloth); Leather = strapped
    trousers; Plate = greaves + knee cops + tassets."""
    sz, lw = p["sz"], p["leg_w"]
    lx = 0.105 * p["sx"]
    pri, trim = CLASS_MAT[cls]

    def z(v):
        return v * sz

    b = Builder("eq_legs_%s_t%d" % (cls, t))
    if cls == "cloth":
        top_rx = p["hip_top"][0] + 0.026 + 0.004 * (t - 1)
        top_ry = p["hip_top"][1] + 0.018 + 0.003 * (t - 1)
        bot_rx = top_rx + 0.066
        bot_ry = top_ry + 0.062
        b.add(loft([(z(0.500), bot_rx, bot_ry, 0.0, 0.0),
                    (z(0.620), (bot_rx + top_rx) * 0.51, (bot_ry + top_ry) * 0.51, 0.0, 0.0),
                    (z(0.870), top_rx, top_ry, 0.0, 0.0)], sides=10),
              pri, "hip")
        if t == 2:      # front sash panel
            b.add(taper(0.0, -bot_ry * 0.62, z(0.500), z(0.860),
                        (0.062, 0.030), (0.070, 0.034)), trim, "hip")
        elif t == 3:    # over-robe front + back panels
            b.add(taper(0.0, -bot_ry * 0.58, z(0.470), z(0.870),
                        (0.090, 0.034), (0.082, 0.038)), trim, "hip")
            b.add(taper(0.0, bot_ry * 0.58, z(0.520), z(0.870),
                        (0.086, 0.032), (0.080, 0.036)), pri, "hip")
    elif cls == "leather":
        th = 0.006 + 0.002 * (t - 1)
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(taper(s * lx, 0.0, z(0.425), z(0.775),
                        (0.090 * lw + th, 0.094 * lw + th),
                        (0.104 * lw + th, 0.108 * lw + th)), pri, "thigh_" + side)
            b.add(taper(s * lx, 0.0, z(0.250), z(0.430),
                        (0.070 * lw + th, 0.076 * lw + th),
                        (0.080 * lw + th, 0.086 * lw + th)), pri, "shin_" + side)
            if t == 2:  # thigh strap
                b.add(box(s * lx - 0.098 * lw - th, s * lx + 0.098 * lw + th,
                          -0.102 * lw - th, 0.102 * lw + th,
                          z(0.590), z(0.632)), trim, "thigh_" + side)
            elif t == 3:  # studded knee pad
                b.add(taper(s * lx, -0.006, z(0.380), z(0.470),
                            (0.076 * lw + th + 0.008, 0.080 * lw + th + 0.008),
                            (0.072 * lw + th + 0.008, 0.076 * lw + th + 0.008)),
                      trim, "shin_" + side)
    else:               # plate
        th = 0.010 + 0.003 * (t - 1)
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(taper(s * lx, 0.0, z(0.470), z(0.750),
                        (0.094 * lw + th, 0.100 * lw + th),
                        (0.104 * lw + th, 0.108 * lw + th)), pri, "thigh_" + side)
            b.add(taper(s * lx, 0.0, z(0.150), z(0.415),
                        (0.062 * lw + th, 0.068 * lw + th),
                        (0.074 * lw + th, 0.080 * lw + th)), pri, "shin_" + side)
            if t >= 2:  # knee cop
                b.add(taper(s * lx, -0.010, z(0.395), z(0.480),
                            (0.064 * lw + th, 0.066 * lw + th),
                            (0.060 * lw + th, 0.060 * lw + th)), trim, "shin_" + side)
            if t == 3:  # front tasset plate
                b.add(box(s * lx - 0.062 * lw - th, s * lx + 0.062 * lw + th,
                          -0.112 * lw - th, -0.060 * lw - th,
                          z(0.500), z(0.760)), pri, "thigh_" + side)
    # F0004 look pass: hem bands / seam bands / greave ridges.
    if cls == "cloth":
        b.add(taper(0.0, 0.0, z(0.520), z(0.566),
                    (bot_rx * 0.96, bot_ry * 0.96), (bot_rx * 1.04, bot_ry * 1.04)), trim, "hip")  # hem band
        if t == 3:
            b.add(box(-0.020, 0.020, -bot_ry - 0.012, -bot_ry + 0.030,
                      z(0.600), z(0.840)), trim, "hip")                                  # rune strip
    elif cls == "leather":
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(box(s * lx - 0.100 * lw - th, s * lx + 0.100 * lw + th,
                      0.100 * lw + th, 0.126 * lw + th, z(0.700), z(0.742)),
                  trim, "thigh_" + side)                                             # back seam band
            if t >= 2:
                b.add(box(s * lx - 0.024, s * lx + 0.024,
                          0.104 * lw + th, 0.122 * lw + th, z(0.596), z(0.628)),
                      trim, "thigh_" + side)                                        # buckle tab
    else:
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(taper(s * lx, 0.0, z(0.180), z(0.410),
                        (0.066 * lw + th, 0.070 * lw + th), (0.078 * lw + th, 0.082 * lw + th)),
                  trim, "shin_" + side)                                            # greave ridge
            if t == 3:
                b.add(box(s * lx - 0.020, s * lx + 0.020,
                          -0.118 * lw - th, -0.092 * lw - th, z(0.520), z(0.560)),
                      trim, "thigh_" + side)                                      # tasset rivet
    return b


def build_eq_boots_tier(cls, t, p):
    """eq_boots_<class>_t<n> - foot box + shaft over the body boot/boot-shaft
    (foot_* + shin_* groups); cloth = soft cuffed boots, leather = tall cuffed
    boots + strap, plate = sabatons + toe caps + ankle guards."""
    sz, lw = p["sz"], p["leg_w"]
    lx = 0.105 * p["sx"]
    pri, trim = CLASS_MAT[cls]

    def z(v):
        return v * sz

    pad = {"cloth": 0.004, "leather": 0.008, "plate": 0.011}[cls] + 0.002 * (t - 1)
    shaft_top = {"cloth": (0.195, 0.235, 0.255),
                 "leather": (0.225, 0.265, 0.290),
                 "plate": (0.240, 0.255, 0.265)}[cls][t - 1]
    b = Builder("eq_boots_%s_t%d" % (cls, t))
    for side, s in (("l", 1.0), ("r", -1.0)):
        b.add(box(s * lx - 0.082 * lw - pad, s * lx + 0.082 * lw + pad,
                  -0.228, 0.070, 0.0, z(0.118)), pri, "foot_" + side)
        b.add(taper(s * lx, 0.0, z(0.118), z(shaft_top),
                    (0.076 * lw + pad, 0.082 * lw + pad),
                    (0.070 * lw + pad, 0.074 * lw + pad)), pri, "shin_" + side)
        if cls == "cloth":
            if t >= 2:  # folded cuff
                b.add(taper(s * lx, 0.0, z(shaft_top - 0.030), z(shaft_top + 0.020),
                            (0.082 * lw + pad + 0.008, 0.088 * lw + pad + 0.008),
                            (0.078 * lw + pad + 0.008, 0.082 * lw + pad + 0.008)),
                      trim if t == 3 else pri, "shin_" + side)
        elif cls == "leather":
            if t >= 2:  # tall boot cuff
                b.add(taper(s * lx, 0.0, z(shaft_top - 0.034), z(shaft_top + 0.030),
                            (0.082 * lw + pad + 0.008, 0.086 * lw + pad + 0.008),
                            (0.078 * lw + pad + 0.008, 0.080 * lw + pad + 0.008)),
                      trim, "shin_" + side)
            if t == 3:  # shin strap
                b.add(box(s * lx - 0.084 * lw - pad, s * lx + 0.084 * lw + pad,
                          -0.088 * lw - pad, 0.088 * lw + pad,
                          z(0.160), z(0.196)), trim, "shin_" + side)
        else:           # plate
            if t >= 2:  # steel toe cap
                b.add(taper(s * lx, -0.170, 0.0, z(0.098),
                            (0.076 * lw + pad + 0.004, 0.062),
                            (0.070 * lw + pad + 0.004, 0.040)), pri, "foot_" + side)
            if t == 3:  # ankle guard
                b.add(taper(s * lx, 0.0, z(0.100), z(0.150),
                            (0.082 * lw + pad + 0.008, 0.088 * lw + pad + 0.008),
                            (0.080 * lw + pad + 0.008, 0.086 * lw + pad + 0.008)),
                      trim, "shin_" + side)
    # F0004 look pass: cuff bands / toe ridges.
    if cls == "cloth":
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(box(s * lx - 0.084 * lw - pad, s * lx + 0.084 * lw + pad,
                      -0.086 * lw - pad, -0.058 * lw - pad, z(0.070), z(0.096)),
                  trim, "foot_" + side)                                           # lace band
    elif cls == "leather":
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(box(s * lx - 0.088 * lw - pad, s * lx + 0.088 * lw + pad,
                      0.088 * lw + pad, 0.108 * lw + pad, z(shaft_top - 0.070), z(shaft_top - 0.040)),
                  trim, "shin_" + side)                                           # rear seam band
    else:
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(box(s * lx - 0.084 * lw - pad, s * lx + 0.084 * lw + pad,
                      -0.230, -0.200, z(0.030), z(0.070)),
                  trim, "foot_" + side)                                           # toe ridge
    return b


def build_eq_hands_tier(cls, t, p):
    """eq_hands_<class>_t<n> - hand wraps / bracers / gauntlets + forearm
    cuffs (hand_* + lowerarm_* groups)."""
    sz, aw = p["sz"], p["arm_w"]
    hx = 0.302 * p["sx"]
    fx = 0.288 * p["sx"]
    pri, trim = CLASS_MAT[cls]

    def z(v):
        return v * sz

    pad = {"cloth": 0.004, "leather": 0.007, "plate": 0.009}[cls] + 0.002 * (t - 1)
    b = Builder("eq_hands_%s_t%d" % (cls, t))
    for side, s in (("l", 1.0), ("r", -1.0)):
        if cls == "cloth":
            b.add(box(s * hx - 0.054 * aw - pad, s * hx + 0.054 * aw + pad,
                      -0.052 * aw - pad, 0.052 * aw + pad,
                      z(0.556), z(0.640)), pri, "hand_" + side)
            if t >= 2:  # wrist wrap
                b.add(taper(s * fx, 0.0, z(0.640), z(0.660 + 0.045 * t),
                            (0.056 * aw + pad, 0.056 * aw + pad),
                            (0.058 * aw + pad, 0.058 * aw + pad)),
                      trim if t == 3 else pri, "lowerarm_" + side)
        elif cls == "leather":
            b.add(taper(s * fx, 0.0, z(0.620), z(0.800),
                        (0.056 * aw + pad, 0.058 * aw + pad),
                        (0.060 * aw + pad, 0.062 * aw + pad)), pri, "lowerarm_" + side)
            if t >= 2:  # hand strap
                b.add(box(s * hx - 0.054 * aw - pad, s * hx + 0.054 * aw + pad,
                          -0.052 * aw - pad, 0.052 * aw + pad,
                          z(0.600), z(0.636)), trim, "hand_" + side)
            if t == 3:  # upper bracer guard
                b.add(taper(s * fx, 0.0, z(0.790), z(0.920),
                            (0.060 * aw + pad + 0.004, 0.062 * aw + pad + 0.004),
                            (0.062 * aw + pad + 0.004, 0.064 * aw + pad + 0.004)),
                      trim, "lowerarm_" + side)
        else:
            b.add(box(s * hx - 0.054 * aw - pad, s * hx + 0.054 * aw + pad,
                      -0.052 * aw - pad, 0.052 * aw + pad,
                      z(0.550), z(0.640)), pri, "hand_" + side)
            b.add(taper(s * fx, 0.0, z(0.640), z(0.800 if t == 1 else 0.860),
                        (0.058 * aw + pad, 0.058 * aw + pad),
                        (0.060 * aw + pad, 0.060 * aw + pad)), pri, "lowerarm_" + side)
            if t >= 2:  # knuckle plate
                b.add(box(s * hx - 0.050 * aw - pad, s * hx + 0.050 * aw + pad,
                          -0.056 * aw - pad - 0.010, -0.056 * aw - pad + 0.020,
                          z(0.590), z(0.640)), trim, "hand_" + side)
            if t == 3:  # elbow cuff
                b.add(taper(s * fx, 0.0, z(0.800), z(0.900),
                            (0.064 * aw + pad, 0.064 * aw + pad),
                            (0.068 * aw + pad, 0.068 * aw + pad)),
                      trim, "lowerarm_" + side)
    # F0004 look pass: wrap bands / knuckle pad / cuff rim.
    if cls == "cloth":
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(box(s * hx - 0.056 * aw - pad, s * hx + 0.056 * aw + pad,
                      0.050 * aw + pad, 0.070 * aw + pad, z(0.590), z(0.620)),
                  trim, "hand_" + side)                                           # back wrap band
    elif cls == "leather":
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(box(s * hx - 0.044 * aw - pad, s * hx + 0.044 * aw + pad,
                      -(0.058 * aw + pad + 0.006), -(0.058 * aw + pad + 0.018),
                      z(0.608), z(0.630)),
                  trim, "hand_" + side)                                           # knuckle pad
    else:
        for side, s in (("l", 1.0), ("r", -1.0)):
            b.add(taper(s * fx, 0.0, z(0.760), z(0.806),
                        (0.062 * aw + pad + 0.006, 0.062 * aw + pad + 0.006),
                        (0.066 * aw + pad + 0.006, 0.066 * aw + pad + 0.006)),
                  trim, "lowerarm_" + side)                                    # cuff rim
    return b


def build_eq_cloak_tier(cls, t, p):
    """eq_cloak_<class>_t<n> - back cloak panel (spine) + clasp (chest).
    Cloth = flowing mage cloak -> mantled cloak; leather = travel cape ->
    hooded shadow cloak; plate = heavy war cloak -> fur collar -> inner cape."""
    sz = p["sz"]
    cw = p["cape_w"]
    pri, trim = CLASS_MAT[cls]

    def z(v):
        return v * sz

    b = Builder("eq_cloak_%s_t%d" % (cls, t))
    if cls == "cloth":
        grow = 0.010 * (t - 1)
        b.add(taper(0.0, 0.250 + 0.004 * (t - 1),
                    z(0.640 - 0.045 * (t - 1)), z(1.255),
                    (cw[0] * (0.94 + 0.04 * (t - 1)) + grow, cw[1] + 0.006 + grow * 0.4),
                    (cw[2] * (0.96 + 0.02 * (t - 1)) + grow, cw[3] + 0.006 + grow * 0.4)),
              pri, "spine")
        if t >= 2:      # shoulder mantle drape
            b.add(taper(0.0, 0.170, z(1.170), z(1.258),
                        (0.198 + grow, 0.090), (0.150 + grow, 0.062)), pri, "chest")
        b.add(box(-0.078 - grow * 2, 0.078 + grow * 2, -0.154 - grow, -0.096,
                  z(1.188), z(1.244)), trim, "chest")
        if t == 3:      # rune trim down the back
            b.add(box(-0.026, 0.026, 0.250 + 0.012, 0.250 + 0.034,
                      z(0.660), z(1.220)), trim, "spine")
    elif cls == "leather":
        b.add(taper(0.0, 0.252, z(0.700 - 0.050 * (t - 1)), z(1.252),
                    (cw[0] * (0.86 + 0.04 * (t - 1)), cw[1] + 0.004),
                    (cw[2] * (0.90 + 0.02 * (t - 1)), cw[3] + 0.004)), pri, "spine")
        if t >= 2:      # cowl roll at the neck
            b.add(taper(0.0, 0.180, z(1.190), z(1.268),
                        (0.176, 0.074), (0.140, 0.050)), pri, "chest")
        if t == 3:      # hood drape hanging over the back
            b.add(taper(0.0, 0.268, z(1.020), z(1.250),
                        (0.132, 0.030), (0.150, 0.036)), pri, "spine")
        b.add(box(-0.070, 0.070, -0.150, -0.096, z(1.190), z(1.242)), trim, "chest")
    else:               # plate
        b.add(taper(0.0, 0.256, z(0.620 - 0.040 * (t - 1)), z(1.255),
                    (cw[0] * (1.02 + 0.05 * (t - 1)), cw[1] + 0.012 + 0.004 * (t - 1)),
                    (cw[2] * 1.01 + 0.010 * (t - 1), cw[3] + 0.008)), pri, "spine")
        if t >= 2:      # fur / steel collar roll
            b.add(taper(0.0, 0.176, z(1.186), z(1.268),
                        (0.190, 0.080), (0.152, 0.054)), trim, "chest")
        if t == 3:      # inner shoulder cape
            b.add(taper(0.0, 0.238, z(0.980), z(1.250),
                        (0.150, 0.030), (0.176, 0.040)), pri, "spine")
        b.add(box(-0.086, 0.086, -0.156, -0.094, z(1.186), z(1.244)), trim, "chest")
    # F0004 look pass: hem weight / clasp gem / hem band.
    if cls == "cloth":
        b.add(box(-0.034, 0.034, 0.250 + 0.040, 0.250 + 0.070,
                  z(0.660), z(0.700)), trim, "spine")                            # hem weight
    elif cls == "leather":
        b.add(box(-0.026, 0.026, -0.128, -0.096,
                  z(1.196), z(1.236)), trim, "chest")                          # clasp gem
    else:
        b.add(taper(0.0, 0.250, z(0.620), z(0.660),
                    (cw[0] * 1.02 + 0.008, cw[1] + 0.004),
                    (cw[0] * 1.02 + 0.008, cw[1] + 0.004)), trim, "spine")  # hem band
    return b


EQ_NODES = ("eq_head_helm", "eq_chest_plate", "eq_legs_greaves",
            "eq_boots_plate", "eq_hands_gauntlets", "eq_cloak_cape")


# A pose maps bone -> (rotations, location).  Rotations are (WORLD axis, deg)
# pairs applied in order, so the signs read the same on any bone whatever its
# roll:  +X leans an upright bone FORWARD (-Y) and swings a hanging limb BACK;
# +Z yaws to the hero's right;  +Y tilts an upright bone to the hero's LEFT.
# A location is an armature-space offset in units (root = whole body bob).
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


# Frames at FPS 50.  Arm swing per Ticket 58: symmetric +/-ARM_SWING on X.
ARM_SWING = 30.0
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
# T0085 battle_idle key poses: A = low guard (exhale), B = high (inhale).
# Feet stay planted (thigh+shin+foot X sum to ~0 so the soles stay flat);
# the left foot leads, the right trails, hips yaw 6 deg with chest countered.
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
CLIP_NAMES = ("idle", "battle_idle", "walk", "attack", "cast", "hit",
              "chop", "mine", "fish", "downed", "dodge", "parry",
              "skill_woodcut", "skill_mine", "skill_forage", "skill_fish", "skill_craft")
# Clips that must loop seamlessly (frame 0 == last frame, asserted pre-export;
# mirrors Units.LOOP_CLIPS + the T0085 battle_idle stance loop).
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


def apply_pose(arm, pose, q_prev):
    """Pose the rig; `q_prev` keeps consecutive keyframes in the same
    quaternion hemisphere (shortest-path slerp - Ticket 58)."""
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
        prev_q = q_prev.get(name)
        if prev_q is not None and prev_q.dot(q) < 0:
            q = -q
        q_prev[name] = q.copy()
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
        q_prev = {}
        for frame, pose in keys:
            apply_pose(arm, pose, q_prev)
            for name in rot_bones:
                arm.pose.bones[name].keyframe_insert("rotation_quaternion", frame=frame)
            for name in move_bones:
                arm.pose.bones[name].keyframe_insert("location", frame=frame)
        set_smooth(act)
        check_loop_frames(act, clip)
        print("  clip %-12s %d keys  rot %d  loc %d" %
              (clip, len(keys), len(rot_bones), len(move_bones)))
    arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
        pb.location = Vector((0.0, 0.0, 0.0))


def report(name, out):
    import json
    import struct

    with open(out, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    nodes = js["nodes"]
    index = dict((n.get("name"), i) for i, n in enumerate(nodes))
    anims = js.get("animations", [])
    skins = js.get("skins", [])
    tris = 0
    per_mesh = {}
    for mesh in js["meshes"]:
        t = 0
        for prim in mesh["primitives"]:
            t += js["accessors"][prim["indices"]]["count"] // 3
        per_mesh[mesh["name"]] = t
        tris += t
    print("GLB %s  %.1f KB  %d tris" % (os.path.basename(out), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], per_mesh[m["name"]]) for m in js["meshes"]])
    print("  mats   %s" % [m["name"] for m in js.get("materials", [])])
    print("  skin   joints %d" % len(skins[0]["joints"]))
    for a in anims:
        acc = js["accessors"][a["samplers"][0]["input"]]
        interp = sorted(set(s.get("interpolation") for s in a["samplers"]))
        print("  clip   %-12s ch %2d  keys %d  %.2f..%.2f s  %s" %
              (a["name"], len(a["channels"]), acc["count"],
               acc["min"][0], acc["max"][0], ",".join(interp)))
    eq = [n["name"] for n in nodes if (n.get("extras") or {}).get("eq_slot")]
    print("  eq     %s" % sorted(eq))
    # --- the T0115 contract ---
    assert len(skins) == 1 and len(skins[0]["joints"]) == 17, "one 17-bone skin"
    assert sorted(a["name"] for a in anims) == sorted(CLIP_NAMES), "named clips mismatch"
    # char-models-upgrade (2026-12-28): the v2 loft body is a detailed
    # stylized humanoid - ~3-5 k tris of body + default outfit (the 2026-12-28
    # ticket band is 4,000-8,000 for the whole model), shade-smoothed with
    # baked weighted normals instead of the v1 chamfer (bevel width 0).
    assert per_mesh.get(name, 0) <= 5000, "v2 body + default outfit over 5,000 tris: %d" % per_mesh.get(name, 0)
    assert tris <= 12000, "whole model over 12,000 tris (F0004 tier aim ~6 000 + body <= 5 000): %d" % tris
    for nm in (("CharRig", name, "weapon_sword", "shield_round", "wp_greatsword",
                "wp_staff", "wp_dagger", "wp_spear", "wp_bow",
                "wp_warhammer", "wp_crossbow", "wp_wand",
                "shield_kite", "shield_tower",
                "hand_r", "hand_l", "head", "spine", "hip")
               + IDENTITIES + EQ_NODES + TIER_NODES):
        assert nm in index, "missing node " + nm
    assert sorted(eq) == sorted(EQ_NODES + TIER_NODES), "eq_* nodes missing their eq_slot extras"
    tier_tris = sum(per_mesh.get(nm, 0) for nm in TIER_NODES)
    print("  tiers  %d nodes, %d tris (avg %.1f)" % (len(TIER_NODES), tier_tris, tier_tris / float(len(TIER_NODES))))
    assert tier_tris <= 6200, "tier nodes over the ~6,000-tri F0004 budget: %d" % tier_tris
    print("  OK")


def finish(name):
    """Build one gendered rig from scratch and export assets/models/<name>.glb.
    ALWAYS resets to an empty factory scene first (T0115 - the factory-Cube
    export bug that blighted the npc_* models cannot recur)."""
    p = PROFILES[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "CONSTANT"
    scn = bpy.context.scene
    scn.render.fps = FPS
    scn.render.fps_base = 1.0
    arm = build_armature(p)
    mats = build_materials()
    # the skinned body (name doubles as the glTF body node name)
    body = build_body(name, p).to_object(mats, arm=arm)
    # char-models-upgrade: the v2 loft body is already organic - skip the v1
    # chamfer (width 0, the rock_boulder precedent) and keep only the
    # shade-smooth + baked weighted-normal half of the T0101 pass.
    bevel.soften(body, width=0.0)
    # identity pieces: bone-parented to head, rescaled via identity_matrix
    idm = identity_matrix(p)
    for piece in IDENTITIES:
        build_identity(piece).to_object(mats, arm=arm, bone="head", world=idm)
    # weapons + shield on the D128 hand sockets
    sword_rest, shield_rest = weapon_rests(p)
    build_sword().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_greatsword().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_staff().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_dagger().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_spear().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_bow().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_warhammer().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_crossbow().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_wand().to_object(mats, arm=arm, bone="hand_r", world=sword_rest)
    build_shield().to_object(mats, arm=arm, bone="hand_l", world=shield_rest)
    build_shield_kite().to_object(mats, arm=arm, bone="hand_l", world=shield_rest)
    build_shield_tower().to_object(mats, arm=arm, bone="hand_l", world=shield_rest)
    # the eq_* slot nodes - skinned shells + the bone-parented helm
    eq_helm = build_eq_helm().to_object(mats, arm=arm, bone="head", world=idm)
    eq_chest = build_eq_chest(p).to_object(mats, arm=arm)
    eq_legs = build_eq_legs(p).to_object(mats, arm=arm)
    eq_boots = build_eq_boots(p).to_object(mats, arm=arm)
    eq_hands = build_eq_hands(p).to_object(mats, arm=arm)
    eq_cloak = build_eq_cloak(p).to_object(mats, arm=arm)
    for obj, slot in ((eq_helm, "head"), (eq_chest, "chest"), (eq_legs, "legs"),
                      (eq_boots, "boots"), (eq_hands, "hands"), (eq_cloak, "cloak")):
        obj["eq_slot"] = slot
    # T0082 - the armor tier nodes: 3 classes x 3 tiers x 6 slots
    # (eq_<slot>_<class>_t<n>), each tagged with the same eq_slot extra.
    tier_objs = []
    for cls in ARMOR_CLASSES:
        for tn in ARMOR_TIERS:
            tier_objs.append((build_eq_head_tier(cls, tn).to_object(
                mats, arm=arm, bone="head", world=idm), "head"))
            tier_objs.append((build_eq_chest_tier(cls, tn, p).to_object(mats, arm=arm), "chest"))
            tier_objs.append((build_eq_legs_tier(cls, tn, p).to_object(mats, arm=arm), "legs"))
            tier_objs.append((build_eq_boots_tier(cls, tn, p).to_object(mats, arm=arm), "boots"))
            tier_objs.append((build_eq_hands_tier(cls, tn, p).to_object(mats, arm=arm), "hands"))
            tier_objs.append((build_eq_cloak_tier(cls, tn, p).to_object(mats, arm=arm), "cloak"))
    for obj, slot in tier_objs:
        obj["eq_slot"] = slot
    # the 12 clips
    build_actions(arm)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    out = os.path.join(DIR, name + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=out, export_format="GLB", export_animation_mode="ACTIONS",
        export_force_sampling=False, export_optimize_animation_size=False,
        export_nla_strips=False, export_anim_slide_to_zero=True,
        export_morph=False, export_texcoords=False, export_extras=True)
    report(name, out)
    if os.environ.get("CHAR_KIT_PREVIEW") == "1":
        preview(name)
    return out


PREVIEW_TINTS = {
    "skin": (0.85, 0.66, 0.50), "hair": (0.25, 0.20, 0.18), "cloak": (0.24, 0.30, 0.42),
    "armor": (0.62, 0.64, 0.70), "accent": (0.85, 0.70, 0.30), "blade": (0.80, 0.82, 0.86),
    "grip": (0.30, 0.22, 0.18), "guard": (0.70, 0.68, 0.60), "shield": (0.45, 0.50, 0.60),
}


def preview(name):
    """Scratch stills for the Dev 2 log only (never wired, never shipped):
    default civilian look + fully equipped battle stance + walk quarter."""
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
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.74, 0.76, 0.80, 1.0)
    for nm, col in PREVIEW_TINTS.items():
        m = bpy.data.materials[nm]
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
    arm = bpy.data.objects["CharRig"]

    def only_id(keep):
        for n in IDENTITIES:
            bpy.data.objects[n].hide_render = (n != keep)

    def gear(on):
        for n in ("weapon_sword", "wp_staff", "wp_greatsword", "wp_dagger",
                  "wp_spear", "wp_bow", "shield_round"):
            bpy.data.objects[n].hide_render = not on

    def eq_on(on, tier=None):
        # T0082: hide every eq_* node (base + 54 tier nodes); on=True shows
        # the base EQ_NODES set, or exactly one class/tier set with tier.
        show = set(EQ_NODES)
        if tier is not None:
            show = set("eq_%s_%s_t%d" % (slot, tier[0], tier[1]) for slot in ARMOR_SLOTS)
        for o in bpy.data.objects:
            if o.name.startswith("eq_") or o.get("eq_slot"):
                o.hide_render = (o.name not in show) if on else True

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
        scn.render.filepath = os.path.join(HERE, "_preview_%s_%s.png" % (name, tag))
        bpy.ops.render.render(write_still=True)

    only_id("id_hair_short" if name == "char_male" else "id_hair_long")
    gear(False)
    eq_on(False)
    shoot("idle_front", 0.0, "idle", 0)
    shoot("idle_q34", 0.62, "idle", 0)
    only_id("id_helm")
    gear(True)
    eq_on(True)
    shoot("battle_front", 0.0, "battle_idle", 0)
    shoot("battle_q34", 0.62, "battle_idle", 0)
    only_id("id_hair_short" if name == "char_male" else "id_hair_long")
    gear(False)
    eq_on(False)
    shoot("walk_q34", 0.62, "walk", 8)
    for cls, tn in (("cloth", 1), ("leather", 2), ("plate", 3)):
        eq_on(True, (cls, tn))
        shoot("tier_%s_t%d" % (cls, tn), 0.0, "battle_idle", 0)
    arm.animation_data.action = None


def main():
    for nm in ("char_male", "char_female"):
        finish(nm)


if __name__ == "__main__":
    main()













