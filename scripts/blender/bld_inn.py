"""
scripts/blender/bld_inn.py - Ticket 31 - the Walled Lamp Inn (bld_inn).

Scripted modelling only (D140 pattern, follows town_elcid.py):

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_inn.py

then embed for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/bld_inn.glb

What it builds (bible 14.5, Ticket 31):
  * `bld_inn` - ONE flat-shaded mesh, origin on the ground at the centre of the
    footprint, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit, the
    doorway on the front (Blender -Y = the game's camera-facing side):
    a two-storey gothic inn 6 u wide x 5 u deep (~3.4 u tall) - rubble-stone
    ground floor, jettied timber upper floor on corbels, a steep slate roof
    with two gable dormers, a big stone chimney, a hanging lamp sign over the
    arched doorway, and warm ember windows front and side.
  * named materials = tint slots: `stone`, `stone_dark`, `wood`, `ember`,
    `roof_slate` (the game swaps every material by name for the palette colour)

Blender axes: X = the inn's LEFT, -Y = its FRONT, +Z = up.
"""

import json
import math
import os
import struct

import bpy
import bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(DIR, "bld_inn.glb")

NAME = "bld_inn"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36}
TRI_BUDGET = 550


def cube(hx, hy, hz):
    x, y, z = hx, hy, hz
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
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


def build_inn():
    """The Walled Lamp Inn: 6 x 5 footprint, ~3.4 u tall, door at -Y front."""
    b = Builder(NAME)
    # ground floor: rubble stone, 6 wide (X) x 5 deep (Y), 0-1.5
    b.add(cube(3.0, 2.5, 0.75), "stone", at(0.0, 0.0, 0.75))
    # stone plinth (slightly wider base course)
    b.add(cube(3.1, 2.6, 0.12), "stone_dark", at(0.0, 0.0, 0.12))
    # jettied timber upper floor: overhangs the front (leans toward camera)
    b.add(cube(2.9, 2.65, 0.5), "wood", at(0.0, -0.15, 2.0))
    # corbels under the jetty (front)
    for cx in (-2.3, -0.8, 0.8, 2.3):
        b.add(cube(0.14, 0.12, 0.22), "stone_dark", at(cx, -2.52, 1.62))
    # steep slate roof: two slopes read as a wedge + ridge (triangular prism via scaled cube)
    b.add(cube(2.95, 0.55, 0.5), "roof_slate", at(0.0, -0.12, 2.75))
    # gable ends (front + back walls of the roof)
    b.add(cube(2.95, 0.14, 0.55), "wood", at(0.0, -2.38, 2.72))
    b.add(cube(2.95, 0.14, 0.55), "wood", at(0.0, 2.14, 2.72))
    # two gable dormers on the roof
    for dx in (-1.5, 1.5):
        b.add(cube(0.55, 0.42, 0.35), "wood", at(dx, -0.9, 3.05))
        b.add(cube(0.62, 0.48, 0.10), "roof_slate", at(dx, -0.9, 3.35))
        b.add(cube(0.16, 0.03, 0.16), "ember", at(dx, -1.12, 3.05))
    # chimney (right rear)
    b.add(cube(0.42, 0.42, 1.05), "stone_dark", at(1.7, 1.5, 3.3))
    b.add(cube(0.52, 0.52, 0.14), "stone", at(1.7, 1.5, 4.28))
    # arched doorway: dark frame + wood door (front, -Y)
    b.add(cube(0.62, 0.1, 0.98), "stone_dark", at(0.0, -2.52, 0.49))
    b.add(cube(0.44, 0.06, 0.78), "wood", at(0.0, -2.55, 0.39))
    b.add(cube(0.30, 0.05, 0.16), "stone_dark", at(0.0, -2.54, 1.06))
    # hanging lamp sign over the door (bracket + warm lamp)
    b.add(cube(0.05, 0.05, 0.42), "wood", at(1.0, -2.62, 1.55))
    b.add(cube(0.05, 0.42, 0.05), "wood", at(1.0, -2.83, 1.75))
    b.add(cube(0.11, 0.11, 0.16), "ember", at(1.0, -2.83, 1.58))
    # windows: warm lit pair on the upper front + one ground-floor side
    for wx in (-1.7, 1.7):
        b.add(cube(0.5, 0.05, 0.42), "ember", at(wx, -2.83, 2.05))
    b.add(cube(0.05, 0.5, 0.42), "ember", at(-3.06, 0.6, 0.75))
    b.add(cube(0.05, 0.5, 0.42), "ember", at(-3.06, -0.9, 0.75))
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
    print("GLB %s  %.1f KB  %d tris" %
          (os.path.basename(OUT_GLB), len(data) / 1024.0, tris))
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
    build_inn().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()