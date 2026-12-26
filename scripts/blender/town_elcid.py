"""
scripts/blender/town_elcid.py - E35-L4 "Gatekeepers" (D217 rework, 2026-12-18)
- the Elcid Village town model.

Authoring script for assets/models/town_elcid.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/town_elcid.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/town_elcid.glb

What it builds (bible 14.5, T0108): `town_elcid` - ONE flat-shaded mesh,
origin on the ground at footprint centre (0, 0, 0), +Z up (the glTF exporter
turns it +Y), 1 tile = 1 unit: a proper walled town block 3 u wide (X) x 2 u
deep (Y) - front face on Blender -Y (glTF +Z, south down col 27) carries the
gatehouse with a `wood` double door in a dark frame plus two flanking towers
with merlons and pyramid roofs (an `ember` window glows on each); side/back
curtain walls and roof massing behind the walls give it real depth
  * named materials = the renderer's tint slots: `stone` - `stone_dark` -
    `wood` - `ember` (the game swaps every material by name for the palette
    colour)

Blender axes: X = width (left-right), -Y = FRONT (south, door side), +Z = up.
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
    """A walled town block 3 u wide (X) x 2 u deep (Y) — T0108: front face on
    Blender -Y (glTF +Z, south down col 27) carries the gatehouse with a `wood`
    double door in a dark frame plus two flanking towers with merlons and
    pyramid roofs; side/back curtain walls and roof massing behind the walls
    give it real depth. Origin at footprint centre (0, 0, 0), ground level."""
    b = Builder(NAME)
    rot45 = Matrix.Rotation(math.radians(45.0), 4, "Z")

    # footprint curtain walls: front (y = -1) + the two sides + the back
    b.add(cube(1.5, 0.12, 0.55), "stone", at(0.0, -0.94, 0.55))      # front wall
    for s in (-1.0, 1.0):
        b.add(cube(0.12, 2.0, 0.25), "stone", at(s * 1.44, 0.0, 0.25))   # side walls
    b.add(cube(3.0, 0.12, 0.25), "stone", at(0.0, 0.94, 0.25))       # back wall
    for i in range(7):                                                    # front merlons
        b.add(cube(0.09, 0.16, 0.08), "stone", at(-0.96 + i * 0.32, -1.0, 1.14))

    # two flanking towers on the front face (their front plane is y = -1.0)
    for s in (-1.0, 1.0):
        tx = s * 0.95
        b.add(cube(0.19, 0.5, 0.8), "stone", at(tx, -0.75, 0.4))          # tower shaft
        b.add(cube(0.22, 0.22, 0.08), "stone_dark", at(tx, -0.75, 1.24))  # crown
        for mx in (-0.15, 0.15):
            for my in (-0.15, 0.15):
                b.add(cube(0.05, 0.05, 0.05), "stone", at(tx + mx, -0.75 + my, 1.39))
        b.add(prism(0.34, 0.0, 1.44, 1.82, 4), "stone_dark",
              Matrix.Translation((tx, -0.75, 0.0)) @ rot45)               # pyramid roof
        b.add(cube(0.045, 0.02, 0.07), "ember", at(tx, -1.0, 0.70))       # lit window
        b.add(cube(0.045, 0.02, 0.07), "ember", at(tx, -1.0, 0.40))

    # the gatehouse: block + crown + 3 merlons + dark frame + wood double door
    b.add(cube(0.5, 0.5, 0.5), "stone", at(0.0, -0.75, 0.5))
    b.add(cube(0.54, 0.54, 0.06), "stone_dark", at(0.0, -0.75, 0.78))
    for mx in (-0.3, 0.0, 0.3):
        b.add(cube(0.05, 0.5, 0.05), "stone", at(mx, -0.75, 0.83))
    b.add(cube(0.20, 0.02, 0.45), "stone_dark", at(0.0, -1.005, 0.45))    # door frame
    b.add(cube(0.20, 0.02, 0.06), "stone_dark", at(0.0, -1.005, 0.69))    # arch
    for dx in (-0.035, 0.035):                                            # double door
        b.add(cube(0.035, 0.035, 0.36), "wood", at(dx, -1.02, 0.36))
    b.add(cube(0.035, 0.02, 0.07), "ember", at(-1.10, -1.0, 0.62))        # wall slits
    b.add(cube(0.035, 0.02, 0.07), "ember", at(1.10, -1.0, 0.62))

    # roof massing behind the walls: two hall blocks with pyramid roofs
    for s in (-1.0, 1.0):
        hx = s * 0.45
        b.add(cube(0.85, 0.8, 0.45), "stone", at(hx, 0.15, 0.45))
        b.add(prism(0.45, 0.0, 0.9, 1.35, 4), "stone_dark",
              Matrix.Translation((hx, 0.15, 0.0)) @ rot45)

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
