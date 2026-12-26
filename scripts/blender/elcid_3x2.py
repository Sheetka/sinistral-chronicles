"""
scripts/blender/elcid_3x2.py - T0108 Elcid 3×2 Town Model (Dev 2 lane)
generates three distant-peak meshes: elcid_town_a.glb, elcid_town_b.glb, elcid_town_c.glb
each <=600 tris, slots elcid_town, elcid_town_light, elcid_town_rock, origin at feet, front +Z.
Run headless from repo root:
   C:\Program Files\Blender Foundation\Blender 5.3\blender.exe --background --python scripts/blender/elcid_3x2.py

Then embed:
   node scripts/convert-3d-model.js assets/models/elcid_town_a.glb
   node scripts/convert-3d-model.js assets/models/elcid_town_b.glb
   node scripts/convert-3d-model.js assets/models/elcid_town_c.glb
"""
import json
import os
import struct

import bpy
import bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")

SLOTS = ("elcid_town", "elcid_town_light", "elcid_town_rock")
SLOT_GREY = {"elcid_town": 0.44, "elcid_town_light": 0.72, "elcid_town_rock": 0.28}
TRI_BUDGET = 600


def cube(hx, hy, hz):
    x, y, z = hx, hy, hz
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def taper(cx, cy, z0, z1, bot, top):
    bx, by = bot
    tx, ty = top
    v = [(cx - bx, cy - by, z0), (cx + bx, cy - by, z0),
         (cx + bx, cy + by, z0), (cx - bx, cy + by, z0),
         (cx - tx, cy - ty, z1), (cx + tx, cy - ty, z1),
         (cx + tx, cy + ty, z1), (cx - tx, cy + ty, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def at(x, y, z, sx=1.0, sy=1.0, sz=1.0):
    return Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1.0))


class Builder(object):
    def __init__(self, name):
        self.name = name
        self.verts = []
        self.faces = []
        self.face_mat = []

    def add(self, part, material, matrix=None):
        verts, faces = part
        base = len(self.verts)
        for p in verts:
            q = Vector(p)
            if matrix is not None:
                q = matrix @ q
            self.verts.append((q.x, q.y, q.z))
        for fc in faces:
            self.faces.append(tuple(base + i for i in fc))
            self.face_mat.append(material)
        return self

    def to_object(self, mats):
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
        return obj


def build_materials():
    mats = {}
    for name in SLOTS:
        m = bpy.data.materials.new(name)
        g = SLOT_GREY[name]
        m.diffuse_color = (g, g, g, 1.0)
        mats[name] = m
    return mats


def report(path, name):
    with open(path, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"]
    mats = [m["name"] for m in js.get("materials", [])]
    print("GLB %s  %.1f KB  %d tris" % (os.path.basename(path), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], len(m["primitives"])) for m in js["meshes"]])
    print("  mats   %s" % mats)
    assert tris <= TRI_BUDGET, "%d tris over the %d budget" % (tris, TRI_BUDGET)
    assert not js.get("animations"), "a world prop carries no clips"
    print("  OK  (%d / %d tris)" % (tris, TRI_BUDGET))


def build_and_export(name, build_fn):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = build_materials()
    b = build_fn()
    b.to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    out = os.path.join(DIR, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report(out, name)

def build_elcid_town_a():
    b = Builder("elcid_town_a")
    b.add(cube(0.42, 0.34, 0.22), "elcid_town", at(0.0, 0.0, 0.11))
    b.add(cube(0.28, 0.24, 0.55), "elcid_town", at(0.0, 0.0, 0.49))
    b.add(taper(0.0, 0.0, 0.76, 1.18, (0.20, 0.16), (0.07, 0.06)), "elcid_town")
    b.add(cube(0.06, 0.05, 0.10), "elcid_town_light", at(0.0, 0.0, 1.18))
    return b


def build_elcid_town_b():
    b = Builder("elcid_town_b")
    b.add(cube(0.50, 0.34, 0.22), "elcid_town", at(0.0, 0.0, 0.11))
    b.add(cube(0.30, 0.24, 0.42), "elcid_town", at(-0.16, 0.02, 0.44))
    b.add(cube(0.30, 0.24, 0.42), "elcid_town", at(0.16, -0.02, 0.44))
    b.add(taper(-0.16, 0.02, 0.82, 1.02, (0.14, 0.12), (0.05, 0.04)), "elcid_town")
    b.add(taper(0.16, -0.02, 0.82, 1.02, (0.14, 0.12), (0.05, 0.04)), "elcid_town")
    b.add(cube(0.06, 0.05, 0.08), "elcid_town_light", at(-0.16, 0.02, 1.02))
    b.add(cube(0.06, 0.05, 0.08), "elcid_town_light", at(0.16, -0.02, 1.02))
    return b


def build_elcid_town_c():
    b = Builder("elcid_town_c")
    b.add(cube(0.50, 0.34, 0.22), "elcid_town", at(0.0, 0.0, 0.11))
    b.add(cube(0.40, 0.20, 0.45), "elcid_town", at(0.0, 0.0, 0.51))
    b.add(taper(0.0, 0.0, 0.92, 1.06, (0.26, 0.14), (0.08, 0.06)), "elcid_town")
    b.add(cube(0.14, 0.06, 0.08), "elcid_town_light", at(0.0, 0.0, 1.04))
    return b


def main():
    build_and_export("elcid_town_a", build_elcid_town_a)
    build_and_export("elcid_town_b", build_elcid_town_b)
    build_and_export("elcid_town_c", build_elcid_town_c)
    print("Elcid 3x2 town model complete: elcid_town_a, elcid_town_b, elcid_town_c exported.")


if __name__ == "__main__":
    main()