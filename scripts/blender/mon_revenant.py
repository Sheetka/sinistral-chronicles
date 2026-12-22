"""
scripts/blender/mon_revenant.py - E35-L3 extension, D215·D216 — Revenant monster stand-in (Batch 1 rigged).
Authoring script for assets/models/mon_revenant.glb. Scripted modelling only (D140).
Run headless: blender.exe --background --python scripts/blender/mon_revenant.py
then embed: node scripts/convert-3d-model.js assets/models/mon_revenant.glb
Contract: ONE skinned mesh, origin at feet, +Z up (glTF -> +Y), ~1.4 u tall (bible §14.12 soldier).
Rig: 17 bones matching MonsterPlaceholders / Units.cloneRig expectations
   (root hip spine chest head upperarm_l/r lowerarm_l/r hand_l/r thigh_l/r shin_l/r foot_l/r).
Materials = tint slots: bone, blight, spectre, body, dark, crown.
Clips: idle · walk · attack · cast · hit (key poses only, CONSTANT interpolation -> glTF STEP).
Blender axes: X=left, -Y=front, +Z=up.
"""

import json, math, os, struct
import bpy, bmesh
from mathutils import Euler, Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(DIR, "mon_revenant.glb")

NAME = "mon_revenant"
SLOTS = ("bone", "blight", "spectre", "body", "dark", "crown")
TRI_BUDGET = 2000
FPS = 50
CLIP_NAMES = ("idle", "walk", "attack", "cast", "hit")
X = (1.0, 0.0, 0.0)
Y = (0.0, 1.0, 0.0)
Z = (0.0, 0.0, 1.0)

# 17 bones — identical armature to hero_rig.py so Units.cloneRig works on monsters.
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

CLIP_FRAMES = {"idle": 50, "walk": 30, "attack": 24, "cast": 28, "hit": 15}


# --- primitives: (verts, faces) with outward winding -------------------------
def box(x0, x1, y0, y1, z0, z1):
    v = [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return v, f

def prism(r0, r1, z0, z1, sides, cx=0.0, cy=0.0):
    v = []
    for i in range(sides):
        a = 2.0 * math.pi * i / sides
        v.append((cx + r0 * math.cos(a), cy + r0 * math.sin(a), z0))
    f = [tuple(reversed(range(sides)))]
    if r1 <= 0.0:
        v.append((cx, cy, z1)); apex = len(v) - 1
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

def at(x, y, z, sx=1.0, sy=1.0, sz=1.0):
    return Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1.0))

def taper(cx, cy, z0, z1, bot, top, dx0=0.0, dx1=0.0, dy0=0.0, dy1=0.0):
    bx, by = bot; tx, ty = top
    cx0, cy0 = cx + dx0, cy + dy0
    cx1, cy1 = cx + dx1, cy + dy1
    v = [(cx0-bx, cy0-by, z0),(cx0+bx, cy0-by, z0),(cx0+bx, cy0+by, z0),(cx0-bx, cy0+by, z0),
         (cx1-tx, cy1-ty, z1),(cx1+tx, cy1-ty, z1),(cx1+tx, cy1+ty, z1),(cx1-tx, cy1+ty, z1)]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return v, f


# --- build: skinned mesh + armature -------------------------------------------
class Builder(object):
    def __init__(self, name):
        self.name = name; self.verts = []; self.faces = []; self.face_mat = []; self.vert_group = []
    def add(self, part, material, group="root", matrix=None):
        verts, faces = part; base = len(self.verts)
        for p in verts:
            q = Vector(p)
            if matrix is not None: q = matrix @ q
            self.verts.append((q.x, q.y, q.z)); self.vert_group.append(group)
        for fc in faces:
            self.faces.append(tuple(base + i for i in fc)); self.face_mat.append(material)
        return self
    def to_object(self, mats, arm=None):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts, [], self.faces); me.update()
        used = []
        for m in self.face_mat:
            if m not in used: used.append(m)
        for m in used: me.materials.append(mats[m])
        for slot in SLOTS:
            if slot not in used and slot not in [m.name for m in me.materials]:
                me.materials.append(mats[slot])
        for poly, m in zip(me.polygons, self.face_mat):
            poly.material_index = used.index(m); poly.use_smooth = False
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        obj = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(obj)
        if arm is not None:
            obj.parent = arm
            mod = obj.modifiers.new("Armature", "ARMATURE")
            mod.object = arm
            for gname in dict.fromkeys(self.vert_group):
                if gname not in obj.vertex_groups:
                    obj.vertex_groups.new(name=gname)
                vg = obj.vertex_groups[gname]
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
        m.diffuse_color = ({'bone':0.80,'blight':0.30,'spectre':0.30,'body':0.80,'dark':0.30,'crown':0.82}[name],) * 3 + (1.0,)
        mats[name] = m
    return mats

# --- clip pose helpers (same contract as hero_rig.py build_actions) ----------------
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
    try:
        curves = act.layers[0].strips[0].channelbag(act.slots[0]).fcurves
    except Exception:
        curves = act.fcurves
    for fc in curves:
        for kp in fc.keyframe_points:
            kp.interpolation = "CONSTANT"


# --- the Revenant monster (gaunt upright bone-frame: ribcage slab, thin limb boxes, ragged shoulder plate) -------
def build_Revenant():
    b = Builder(NAME)
    b.add(prism(0.100, 0.060, 0.000, 0.200, 6), "bone", "root")        # root flare narrow
    b.add(box(-0.15, 0.15, 0.000, 0.200, 0.600, 0.800), "bone", "spine")   # ribcage slab
    b.add(box(-0.05, 0.05, 0.200, 1.000, 0.150, 0.250), "bone", "chest")   # chest slab
    b.add(box(-0.08, 0.08, 1.000, 1.300, 0.200, 0.300), "body", "head")     # head
    b.add(box(-0.12, -0.02, 1.300, 1.450, 0.100, 0.150), "crown", "head")       # shoulder plate
    b.add(box(-0.08, 0.08, 0.550, 0.850, 0.100, 0.150), "blight", "upperarm_l")  # left forearm
    b.add(box(0.05, 0.20, 0.550, 0.850, 0.100, 0.150), "blight", "upperarm_r")   # right forearm
    b.add(box(-0.10, 0.05, 0.200, 0.500, 0.150, 0.250), "dark", "thigh_l")      # left thigh
    b.add(box(0.05, 0.15, 0.200, 0.500, 0.150, 0.250), "dark", "thigh_r")      # right thigh
    b.add(box(-0.08, 0.03, 0.100, 0.350, 0.100, 0.200), "dark", "shin_l")      # left shin
    b.add(box(0.05, 0.10, 0.100, 0.350, 0.100, 0.200), "dark", "shin_r")      # right shin
    b.add(box(-0.05, 0.05, 0.020, 0.200, 0.080, 0.150), "spectre", "foot_l")   # left foot
    b.add(box(0.05, 0.10, 0.020, 0.200, 0.080, 0.150), "spectre", "foot_r")   # right foot
    # degenerate tris at origin so every tint slot appears in the GLB export
    b.add((((0,0,0),(0.01,0,0),(0,0.01,0)), [(0,1,2)]), "body", "root")
    b.add((((0,0,0),(0.01,0,0),(0,0.01,0)), [(0,1,2)]), "dark", "root")
    return b

# --- clip data: key poses only (STEP), durations per bible 14.5 ----------------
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
        keys = CLIPS[clip]
        act = bpy.data.actions.new(clip)
        act.use_fake_user = True
        arm.animation_data.action = act
        for frame, pose in keys:
            if pose:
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


def report():
    with open(OUT_GLB, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"] // 3
    mats = [m["name"] for m in js.get("materials", [])]
    skins = js.get("skins", [])
    anims = js.get("animations", [])
    print("GLB %s  %.1f KB  %d tris" % (os.path.basename(OUT_GLB), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], len(m["primitives"])) for m in js["meshes"]])
    print("  mats   %s" % mats)
    print("  joints %d" % (len(skins[0]["joints"]) if skins else 0))
    clips = sorted(a["name"] for a in anims)
    print("  clips  %s" % clips)
    assert len(js["meshes"]) == 1 and js["meshes"][0]["name"] == NAME, "one mesh named " + NAME
    assert sorted(mats) == sorted(SLOTS), "materials must be the tint slots %s" % (SLOTS,)
    assert tris <= TRI_BUDGET, "%d tris over the %d budget" % (tris, TRI_BUDGET)
    assert skins and len(skins[0]["joints"]) > 0, "GLB must carry a skin (17 bones)"
    assert len(clips) == len(CLIP_NAMES) and clips == sorted(list(CLIP_NAMES)), "5 clips idle/walk/attack/cast/hit"
    print("  OK  (%d / %d tris)" % (tris, TRI_BUDGET))

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "CONSTANT"
    scn = bpy.context.scene
    scn.render.fps = FPS
    scn.render.fps_base = 1.0
    mats = build_materials()
    arm = build_armature()
    build_Revenant().to_object(mats, arm=arm)
    build_actions(arm)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=True)
    report()

if __name__ == "__main__":
    main()


