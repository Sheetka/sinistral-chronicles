r"""
scripts/blender/mon_kit.py - T0137 - the monster v2 authoring kit.

Shared kit for the six rigged monster meshes (assets/models/mon_*.glb):
mon_carrion, mon_wraith, mon_behemoth, mon_sovereign (T0137 core 4) plus the
stretch pair mon_wayay + mon_revenant.  Scripted modelling only (D140).

Run headless from the repo root:

  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" ^
      --background --python scripts/blender/mon_carrion.py

then embed for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/mon_carrion.glb

Contract (bible 14.4 / 14.12, D215 / D216):
  * ONE skinned mesh named mon_<name>, the 17-bone MonsterRig (identical bone
    names to hero_rig / CharRig so Units.cloneRig works), origin at the ground
    contact, +Z up in Blender (-> +Y in the glTF), front -Y in Blender
    (-> +Z in the glTF).  1 tile = 1.0 u.
  * rigid weights per part (D126): every helper part carries ONE vertex group.
  * clips idle . walk . attack . cast . hit (D128 names, STEP key poses),
    same durations as the shipped Ticket 36 batch.
  * tint slots = the six names bone . blight . spectre . body . dark . crown
    (MonsterPlaceholders.meshTint maps them); each species uses its own
    subset (bible 14.12 table), at least two slots.
  * <= 2000 tris per mesh (TRI_BUDGET).
  * the T0101 bevel.soften() pass runs AFTER the vertex groups: 1-segment
    chamfer on hard 90 degree edges, smooth shading + weighted normals - the
    char-pair v2 finish, so the monsters read a generation newer than the
    box batch.

finish() ALWAYS starts with read_factory_settings(use_empty=True) - the
factory-Cube export bug that blighted the npc_* models cannot recur.
"""

import json
import math
import os
import struct
import sys

import bpy
import bmesh
from mathutils import Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")

if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bevel  # T0101 / T0137 - the v2 chamfer + smooth / weighted-normal pass

FPS = 50
X = (1.0, 0.0, 0.0)
Y = (0.0, 1.0, 0.0)
Z = (0.0, 0.0, 1.0)

SLOTS = ("bone", "blight", "spectre", "body", "dark", "crown")
SLOT_GREY = {"bone": 0.80, "blight": 0.30, "spectre": 0.30, "body": 0.80,
             "dark": 0.30, "crown": 0.82}
TRI_BUDGET = 2000
CLIP_NAMES = ("idle", "walk", "attack", "cast", "hit")
BEVEL_WIDTH = 0.008

# 17 bones - identical armature to hero_rig.py / char_kit.py so
# Units.cloneRig works on every monster mesh.
BONES = [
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

# --- primitives: (verts, faces) with outward winding -------------------------
def box(x0, x1, y0, y1, z0, z1):
    v = [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return v, f

def prism(r0, r1, z0, z1, sides, cx=0.0, cy=0.0):
    """An n-gon prism / cone along +Z (r1 = 0 -> a point)."""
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

def taper(cx, cy, z0, z1, bot, top, dx0=0.0, dx1=0.0, dy0=0.0, dy1=0.0):
    """A box whose bottom half-size is bot (x, y) and top is top."""
    bx, by = bot
    tx, ty = top
    cx0, cy0 = cx + dx0, cy + dy0
    cx1, cy1 = cx + dx1, cy + dy1
    v = [(cx0-bx, cy0-by, z0),(cx0+bx, cy0-by, z0),(cx0+bx, cy0+by, z0),(cx0-bx, cy0+by, z0),
         (cx1-tx, cy1-ty, z1),(cx1+tx, cy1-ty, z1),(cx1+tx, cy1+ty, z1),(cx1-tx, cy1+ty, z1)]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return v, f

def loft(rings, sides=12, cap_bottom=True, cap_top=True):
    """The char_kit v2 organic primitive: an elliptical ring loft stacked
    along +Z.  `rings` = list of (z, rx, ry, cx, cy), bottom -> top; each ring
    is an ellipse of radii (rx, ry) centred on (cx, cy) at height z.  Each
    loft is its own closed island; Builder.to_object's normal recalc keeps
    the shells outward."""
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

def place(x, y, z, sx=1.0, sy=1.0, sz=1.0, rx=0.0, ry=0.0, rz=0.0):
    """Translate + rotate (degrees, Z then X then Y) + scale a local part."""
    m = Matrix.Translation((x, y, z))
    if rz:
        m = m @ Matrix.Rotation(math.radians(rz), 4, "Z")
    if rx:
        m = m @ Matrix.Rotation(math.radians(rx), 4, "X")
    if ry:
        m = m @ Matrix.Rotation(math.radians(ry), 4, "Y")
    return m @ Matrix.Diagonal((sx, sy, sz, 1.0))


# --- build: skinned mesh + armature -------------------------------------------
class Builder(object):
    """Accumulates flat parts into ONE mesh: vertices, faces, one material
    slot per face and one bone group per vertex (rigid weights, D126)."""
    def __init__(self, name):
        self.name = name
        self.verts = []
        self.faces = []
        self.face_mat = []
        self.vert_group = []
    def add(self, part, material, group="root", matrix=None):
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
    def to_object(self, mats, arm):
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
        obj.parent = arm
        mod = obj.modifiers.new("Armature", "ARMATURE")
        mod.object = arm
        for gname in dict.fromkeys(self.vert_group):
            vg = obj.vertex_groups.new(name=gname)
            idx = [i for i, g in enumerate(self.vert_group) if g == gname]
            if idx:
                vg.add(idx, 1.0, "REPLACE")
        return obj


def build_armature():
    ad = bpy.data.armatures.new("MonsterRig")
    arm = bpy.data.objects.new("MonsterRig", ad)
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

# --- clip pose helpers (same contract as hero_rig.py build_actions) ----------
def mirror(pose):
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

def set_constant(act):
    """T0157: BEZIER (was CONSTANT/STEP) so the dense key arcs read fluid."""
    try:
        curves = act.layers[0].strips[0].channelbag(act.slots[0]).fcurves
    except Exception:
        curves = act.fcurves
    for fc in curves:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"


# --- clip data: key poses only (STEP), same durations as the Ticket 36 batch --
_IDLE_A = {"spine": [(X, 1)], "head": [(X, -1)], "root": ([], (0.0, 0.0, 0.012))}
_IDLE_B = {"spine": [(X, -1)], "head": [(X, 1)], "root": ([], (0.0, 0.0, -0.012))}
_WALK_A = {"thigh_l": [(X, -28)], "shin_l": [(X, 16)], "thigh_r": [(X, 22)], "shin_r": [(X, 26)],
           "spine": [(X, 5)], "root": ([], (0.0, 0.0, -0.015))}
_WALK_B = {"thigh_l": [(X, -4)], "shin_l": [(X, 24)], "thigh_r": [(X, 4)], "shin_r": [(X, 10)],
           "spine": [(X, 4)], "root": ([], (0.0, 0.0, 0.020))}
_ATTACK = {"upperarm_r": [(X, 104), (Y, 24)], "lowerarm_r": [(X, -34)],
           "chest": [(Z, -14)], "spine": [(X, -7), (Z, -6)],
           "head": [(X, -4)], "upperarm_l": [(X, -14)], "lowerarm_l": [(X, -20)],
           "root": ([], (0.0, 0.020, 0.012))}
_CAST = {"upperarm_r": [(X, -58), (Y, 10)], "lowerarm_r": [(X, -52)],
         "hand_r": [(X, 80)], "upperarm_l": [(X, -8), (Y, -10)], "lowerarm_l": [(X, -8)],
         "spine": [(X, -5)], "head": [(X, -5)],
         "root": ([], (0.0, 0.0, 0.010))}
_HIT = {"spine": [(X, -15)], "chest": [(X, -6)], "head": [(X, -14)],
        "upperarm_l": [(X, -16), (Y, -12)], "lowerarm_l": [(X, -12)],
        "upperarm_r": [(X, -18), (Y, 14)], "lowerarm_r": [(X, -22)],
        "root": ([], (0.0, 0.060, -0.012))}

CLIPS = {
    "idle": [(0, {}), (12, _IDLE_A), (25, {}), (37, _IDLE_B), (50, {})],
    "walk": [(0, _WALK_A), (8, _WALK_B), (15, mirror(_WALK_A)), (23, mirror(_WALK_B)), (30, {})],
    "attack": [(0, {}), (5, _ATTACK), (11, _ATTACK), (24, {})],
    "cast": [(0, {}), (7, _CAST), (14, _CAST), (28, {})],
    "hit": [(0, {}), (3, _HIT), (7, _HIT), (15, {})],
}

def build_actions(arm):
    arm.animation_data_create()
    for clip in CLIP_NAMES:
        keys = dense_keys(CLIPS[clip])
        act = bpy.data.actions.new(clip)
        act.use_fake_user = True
        arm.animation_data.action = act
        for frame, pose in keys:
            apply_pose(arm, pose)
            for pb in arm.pose.bones:
                pb.keyframe_insert("rotation_quaternion", frame=frame)
                pb.keyframe_insert("location", frame=frame)
        set_constant(act)
        print("  clip %-6s %d keys" % (clip, len(keys)))
    arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
        pb.location = Vector((0.0, 0.0, 0.0))


# --- the GLB report + asserts ------------------------------------------------
def report(name, out, required):
    with open(out, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"] // 3
    mats = sorted(m["name"] for m in js.get("materials", []))
    skins = js.get("skins", [])
    anims = js.get("animations", [])
    clips = sorted(a["name"] for a in anims)
    print("GLB %s  %.1f KB  %d tris" % (os.path.basename(out), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], len(m["primitives"])) for m in js["meshes"]])
    print("  mats   %s" % mats)
    print("  joints %d" % (len(skins[0]["joints"]) if skins else 0))
    print("  clips  %s" % clips)
    assert len(js["meshes"]) == 1 and js["meshes"][0]["name"] == name, "one mesh named " + name
    assert tris <= TRI_BUDGET, "%d tris over the %d budget" % (tris, TRI_BUDGET)
    assert len(mats) >= 2 and set(mats) <= set(SLOTS), "tint slots must be a >=2 subset of %s, got %s" % (SLOTS, mats)
    for r in required:
        assert r in mats, "missing tint slot %s (got %s)" % (r, mats)
    assert skins and len(skins[0]["joints"]) == 17, "GLB must carry the 17-bone skin"
    assert clips == sorted(list(CLIP_NAMES)), "5 clips idle/walk/attack/cast/hit"
    print("  OK  (%d / %d tris, slots %s)" % (tris, TRI_BUDGET, ",".join(mats)))


# --- finish: factory reset -> mesh -> bevel -> clips -> GLB -> report --------
def finish(name, builder, required, width=BEVEL_WIDTH):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "CONSTANT"
    scn = bpy.context.scene
    scn.render.fps = FPS
    scn.render.fps_base = 1.0
    mats = build_materials()
    arm = build_armature()
    obj = builder.to_object(mats, arm=arm)
    bevel.soften(obj, width=width)
    build_actions(arm)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    out = os.path.join(DIR, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=True)
    report(name, out, required)
    return out
