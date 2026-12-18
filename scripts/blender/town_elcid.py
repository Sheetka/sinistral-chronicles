"""
scripts/blender/town_elcid.py - E35-L4 "Gatekeepers" (D217 rework, 2026-12-18)
- the Elcid Village town model.

Authoring script for assets/models/town_elcid.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/town_elcid.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/town_elcid.glb

What it builds (bible 14.5):
  * `town_elcid` - ONE flat-shaded mesh, origin on the ground at the middle of
    the portal, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: a small
    walled citadel - a curtain wall with 7 merlons, two flanking towers with
    crowns, merlons and pyramid roofs (an `ember` window glows on each), and a
    central gatehouse with its own crown + 3 merlons and a dark framed doorway
    holding a `wood` double door - 2.20 u wide x 2.38 u tall (the 2-tile portal
    is 2 u wide; the shipped 2D art is 2.08 x 2.0 u)
  * named materials = the renderer's tint slots: `stone` - `stone_dark` -
    `wood` - `ember` (the game swaps every material by name for the palette
    colour)

Blender axes: X = the town's LEFT, -Y = its FRONT, +Z = up.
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
OUT_GLB = os.path.join(DIR, "town_elcid.glb")

NAME = "town_elcid"
SLOTS = ("stone", "stone_dark", "wood", "ember")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42, "ember": 0.86}
TRI_BUDGET = 2000


# --- primitives: (verts, faces) with outward winding -------------------------
def cube(hx, hy, hz):
    """A box centred on the origin with half-sizes (hx, hy, hz)."""
    x, y, z = hx, hy, hz
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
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


def at(x, y, z, sx=1.0, sy=1.0, sz=1.0):
    """Translate + scale."""
    return Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1.0))


# --- the mesh builder --------------------------------------------------------
class Builder(object):
    """Accumulates flat-shaded parts into ONE mesh: vertices, faces and a
    material slot name per face."""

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
        # every part is its own island, so recalc gives each shell outward normals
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


# --- the town ------------------------------------------------------------------
def build_town():
    """A curtain wall + two towers + a gatehouse with a wood door and lit windows."""
    b = Builder(NAME)
    rot45 = Matrix.Rotation(math.radians(45.0), 4, "Z")
    b.add(cube(1.05, 0.18, 0.45), "stone", at(0.0, 0.0, 0.45))            # curtain wall
    for i in range(7):                                                     # wall merlons
        b.add(cube(0.09, 0.16, 0.08), "stone", at(-0.96 + i * 0.32, 0.0, 0.98))
    for s in (-1.0, 1.0):
        tx = s * 0.88
        b.add(cube(0.19, 0.19, 0.85), "stone", at(tx, 0.0, 0.85))         # tower shaft
        b.add(cube(0.22, 0.22, 0.08), "stone_dark", at(tx, 0.0, 1.74))    # crown
        for mx in (-0.15, 0.15):
            for my in (-0.15, 0.15):
                b.add(cube(0.05, 0.05, 0.05), "stone", at(tx + mx, my, 1.87))  # merlons
        b.add(prism(0.34, 0.0, 1.90, 2.38, 4), "stone_dark",
              Matrix.Translation((tx, 0.0, 0.0)) @ rot45)                  # pyramid roof
        b.add(cube(0.045, 0.02, 0.07), "ember", at(tx, -0.20, 1.20))       # windows
        b.add(cube(0.045, 0.02, 0.07), "ember", at(tx, -0.20, 0.80))
    # the gatehouse: block + crown + 3 merlons + dark frame + wood door + arch
    b.add(cube(0.42, 0.24, 0.62), "stone", at(0.0, -0.04, 0.62))
    b.add(cube(0.46, 0.26, 0.06), "stone_dark", at(0.0, -0.04, 1.29))
    for mx in (-0.34, 0.0, 0.34):
        b.add(cube(0.09, 0.24, 0.08), "stone", at(mx, -0.04, 1.42))
    b.add(cube(0.20, 0.03, 0.40), "stone_dark", at(0.0, -0.285, 0.40))   # door frame
    b.add(cube(0.13, 0.03, 0.06), "stone_dark", at(0.0, -0.285, 0.84))   # arch
    b.add(cube(0.15, 0.035, 0.36), "wood", at(0.0, -0.29, 0.36))         # door
    b.add(cube(0.035, 0.02, 0.07), "ember", at(-0.56, -0.185, 0.62))     # wall slits
    b.add(cube(0.035, 0.02, 0.07), "ember", at(0.56, -0.185, 0.62))
    return b


# --- main --------------------------------------------------------------------
def report():
    """Read the GLB back and prove the contract the renderer loads (D125 / D140)."""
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
    build_town().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()
