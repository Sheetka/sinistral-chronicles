"""
scripts/blender/mon_revenant.py - E35-L3 extension, D215·D216 — Revenant monster stand-in.
Authoring script for assets/models/mon_revenant.glb. Scripted modelling only (D140).
Run headless: blender.exe --background --python scripts/blender/mon_revenant.py
then embed: node scripts/convert-3d-model.js assets/models/mon_revenant.glb
Contract: ONE flat-shaded mesh, origin at foot, +Z up (glTF -> +Y), ~2.0u tall / ~1.0u wide.
Materials = tint slots: bone, blight, spectre, body, dark, crown.
Blender axes: X=left, -Y=front, +Z=up.
"""

import json, math, os, struct
import bpy, bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(DIR, "mon_revenant.glb")

NAME = "mon_revenant"
SLOTS = ("bone", "blight", "spectre", "body", "dark", "crown")
TRI_BUDGET = 2000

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

class Builder(object):
    def __init__(self, name):
        self.name = name; self.verts = []; self.faces = []; self.face_mat = []; self.vert_group = []
    def add(self, part, material, group=None, matrix=None):
        verts, faces = part; base = len(self.verts)
        for p in verts:
            q = Vector(p)
            if matrix is not None: q = matrix @ q
            self.verts.append((q.x, q.y, q.z)); self.vert_group.append(group)
        for fc in faces:
            self.faces.append(tuple(base + i for i in fc)); self.face_mat.append(material)
        return self
    def to_object(self, mats):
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
        return obj

def build_materials():
    mats = {}
    for name in SLOTS:
        m = bpy.data.materials.new(name)
        m.diffuse_color = ({'bone':0.80,'blight':0.30,'spectre':0.30,'body':0.80,'dark':0.30,'crown':0.82}[name],) * 3 + (1.0,)
        mats[name] = m
    return mats



# --- the Revenant (bony soldier with a tattered cloak) ------------------------
def build_revenant():
    b = Builder(NAME)
    # skeletal spine
    b.add(prism(0.08, 0.05, 0.000, 1.300, 8), "bone")
    # skull (a small sphere)
    b.add(ball(0.18, 1), "body", at(0.0, 0.0, 1.40, 1.00, 1.00, 0.90))
    # tattered cloak flaps (two wedges)
    b.add(taper(0.0, 0.0, 0.800, 1.350, (0.25, 0.05), (0.40, 0.05)), "body")
    b.add(taper(0.0, 0.0, 0.800, 1.350, (-0.40, 0.05), (0.25, 0.05)), "body")
    # legs + arms
    b.add(box(-0.08, -0.03, -0.10, 0.02, 0.60, 0.85), "dark")
    b.add(box(0.03, 0.08, -0.10, 0.02, 0.60, 0.85), "dark")
    b.add(box(-0.15, -0.02, -0.08, 0.02, 0.55, 0.75), "dark")
    b.add(box(0.02, 0.15, -0.08, 0.02, 0.55, 0.75), "dark")
    # degenerate tris at origin so every tint slot appears in the GLB export
    b.add((((0,0,0),(0.01,0,0),(0,0.01,0)), [(0,1,2)]), "blight")
    b.add((((0,0,0),(0.01,0,0),(0,0.01,0)), [(0,1,2)]), "spectre")
    b.add((((0,0,0),(0.01,0,0),(0,0.01,0)), [(0,1,2)]), "crown")
    return b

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
    print("GLB %s  %.1f KB  %d tris" % (os.path.basename(OUT_GLB), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], len(m["primitives"])) for m in js["meshes"]])
    print("  mats   %s" % mats)
    assert len(js["meshes"]) == 1 and js["meshes"][0]["name"] == NAME, "one mesh named " + NAME
    assert sorted(mats) == sorted(SLOTS), "materials must be the tint slots %s" % (SLOTS,)
    assert tris <= TRI_BUDGET, "%d tris over the %d budget" % (tris, TRI_BUDGET)
    assert not js.get("animations"), "a world prop carries no clips"
    print("  OK  (%d / %d tris)" % (tris, TRI_BUDGET))

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = build_materials()
    build_revenant().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()

if __name__ == "__main__":
    main()