"""Ticket 54 shared NPC rig kit (first chunk: primitives, builder, armature, materials)."""
import math, os
import bpy
import bmesh
from mathutils import Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")

BONES = [
    ("root",       (0.000, 0.000, 0.00), (0.000, 0.000, 0.16), None, False),
    ("hip",        (0.000, 0.000, 0.76), (0.000, 0.000, 0.88), "root", False),
    ("spine",      (0.000, 0.000, 0.88), (0.000, 0.000, 1.06), "hip", True),
    ("chest",      (0.000, 0.000, 1.06), (0.000, 0.000, 1.24), "spine", True),
    ("head",       (0.000, 0.000, 1.24), (0.000, 0.000, 1.55), "chest", True),
    ("upperarm_l", (0.245, 0.000, 1.14), (0.285, 0.000, 0.90), "chest", False),
    ("lowerarm_l", (0.285, 0.000, 0.90), (0.300, 0.000, 0.68), "upperarm_l", True),
    ("hand_l",     (0.300, 0.000, 0.68), (0.310, 0.000, 0.58), "lowerarm_l", True),
    ("upperarm_r", (-0.245, 0.000, 1.14), (-0.285, 0.000, 0.90), "chest", False),
    ("lowerarm_r", (-0.285, 0.000, 0.90), (-0.300, 0.000, 0.68), "upperarm_r", True),
    ("hand_r",     (-0.300, 0.000, 0.68), (-0.310, 0.000, 0.58), "lowerarm_r", True),
    ("thigh_l",    (0.105, 0.000, 0.74), (0.105, 0.000, 0.40), "hip", False),
    ("shin_l",     (0.105, 0.000, 0.40), (0.105, 0.000, 0.10), "thigh_l", True),
    ("foot_l",     (0.105, 0.000, 0.10), (0.105, -0.20, 0.04), "shin_l", True),
    ("thigh_r",    (-0.105, 0.000, 0.74), (-0.105, 0.000, 0.40), "hip", False),
    ("shin_r",     (-0.105, 0.000, 0.40), (-0.105, 0.000, 0.10), "thigh_r", True),
    ("foot_r",     (-0.105, 0.000, 0.10), (-0.105, -0.20, 0.04), "shin_r", True),
]
FPS = 50
X = (1.0, 0.0, 0.0)
Y = (0.0, 1.0, 0.0)
Z = (0.0, 0.0, 1.0)

def box(x0, x1, y0, y1, z0, z1):
    v = [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return v, f

def taper(cx, cy, z0, z1, bot, top, dx0=0.0, dx1=0.0, dy0=0.0, dy1=0.0):
    bx, by = bot; tx, ty = top
    v = [(cx-bx+dx0, cy-by+dy0, z0),(cx+bx+dx0, cy-by+dy0, z0),(cx+bx+dx0, cy+by+dy0, z0),(cx-bx+dx0, cy+by+dy0, z0),
         (cx-tx+dx1, cy-ty+dy1, z1),(cx+tx+dx1, cy-ty+dy1, z1),(cx+tx+dx1, cy+ty+dy1, z1),(cx-tx+dx1, cy+ty+dy1, z1)]
    f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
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

# --- Builder ---
class Builder(object):
    def __init__(self, name):
        self.name = name
        self.verts = []
        self.faces = []
        self.face_mat = []
        self.vert_group = []

    def add(self, part, material="outfit", group="root", matrix=None):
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

    def to_object(self, mats, arm=None):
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

# --- armature ---
def build_armature():
    ad = bpy.data.armatures.new("NPCRig")
    arm = bpy.data.objects.new("NPCRig", ad)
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

# --- materials (tint slots) ---
def build_materials():
    mats = {}
    for name in ("skin", "hair", "outfit", "trim"):
        m = bpy.data.materials.new(name)
        m.diffuse_color = ({'skin':0.80,'hair':0.30,'outfit':0.36,'trim':0.74}[name],) * 3 + (1.0,)
        mats[name] = m
    return mats

# --- shared universal body parts (hero proportions) ---
def build_base_body():
    """Returns a Builder with the universal body parts (legs, arms, torso, head, cape)."""
    b = Builder("Body")
    for side, s in (("l", 1.0), ("r", -1.0)):
        b.add(box(s*0.105 - 0.072, s*0.105 + 0.072, -0.215, 0.080, 0.000, 0.115),
              "outfit", "foot_" + side)
        b.add(taper(s*0.105, 0.0, 0.420, 0.760, (0.062, 0.068), (0.078, 0.084)),
              "outfit", "shin_" + side)
        b.add(taper(s*0.105, 0.0, 0.920, 0.760, (0.078, 0.086), (0.098, 0.102)),
              "outfit", "thigh_" + side)
        b.add(taper(s*0.302, 0.0, 0.560, 0.700, (0.046, 0.050), (0.052, 0.056)),
              "skin", "hand_" + side)
        b.add(taper(s*0.288, 0.0, 0.680, 0.920, (0.056, 0.056), (0.062, 0.062)),
              "outfit", "lowerarm_" + side)
        b.add(taper(s*0.255, 0.0, 0.900, 1.145, (0.060, 0.060), (0.072, 0.072)),
              "outfit", "upperarm_" + side)
        b.add(taper(s*0.228, 0.0, 1.100, 1.250, (0.090, 0.120), (0.072, 0.100)),
              "outfit", "upperarm_" + side)
    b.add(taper(0.0, 0.0, 0.700, 0.880, (0.150, 0.100), (0.162, 0.106)), "outfit", "hip")
    b.add(taper(0.0, 0.0, 0.860, 0.925, (0.172, 0.113), (0.170, 0.111)), "trim", "hip")
    b.add(taper(0.0, 0.0, 0.900, 1.080, (0.158, 0.100), (0.180, 0.112)), "outfit", "spine")
    b.add(taper(0.0, 0.0, 1.060, 1.235, (0.190, 0.116), (0.206, 0.122)), "outfit", "chest")
    b.add(taper(0.0, 0.0, 1.200, 1.300, (0.072, 0.072), (0.068, 0.068)), "skin", "chest")
    b.add(taper(0.0, 0.168, 0.660, 1.260, (0.168, 0.034), (0.196, 0.030)), "outfit", "spine")
    b.add(ball(0.175, 1), "skin", "head",
          Matrix.Translation((0.0, 0.005, 1.375)) @ Matrix.Diagonal((1.0, 0.96, 1.02, 1.0)))
    return b
