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
turns it +Y), 1 tile = 1 unit: a walled town block exactly 3 u wide (X) x 2 u
deep (Y) on a dark plinth. Front face on Blender -Y (glTF +Z, south down
col 27): crenellated curtain wall (1.1 u front, 1.0 u sides + back), central
gatehouse (to 1.58 u) with a dark-framed 0.9 u `wood` double door and two
`ember` sconces, two flanking towers (to 2.05 u) with pointed dark roofs and
`ember` slits, and two steep pitched-roof halls (ridges 1.32 / 1.18 u) rising
behind the wall.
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


def gable(hx, hy, z0, z1):
    """A pitched ridge roof along X: base x +/-hx, y +/-hy at z0, ridge at y=0
    and height z1 (a watertight 5-face shell: soffit, two slopes, two gables)."""
    v = [(-hx, -hy, z0), (hx, -hy, z0), (hx, hy, z0), (-hx, hy, z0),
         (-hx, 0.0, z1), (hx, 0.0, z1)]
    f = [(3, 2, 1, 0),        # soffit (faces down)
         (0, 1, 5, 4),        # south slope (Blender -Y, the camera side)
         (2, 3, 4, 5),        # north slope
         (1, 2, 5),           # east gable triangle
         (3, 0, 4)]           # west gable triangle
    return v, f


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
    """A walled town block 3 u wide (X) x 2 u deep (Y) - T0108 (user pick:
    Option A, the refined walled town gate). Crenellated curtain wall all
    round (1.1 u front / 1.0 u sides + back), central gatehouse (to 1.58 u)
    with a dark-framed 0.9 u wood double door, two flanking towers (to
    2.05 u) with pointed dark roofs + ember slits, and two steep pitched-roof
    halls (ridges 1.32 / 1.18 u) rising behind the wall. Origin at footprint
    centre (0, 0, 0), ground level; nothing outside x -1.5..1.5,
    y -1.0..1.0, z >= 0."""
    b = Builder(NAME)
    rot45 = Matrix.Rotation(math.radians(45.0), 4, "Z")

    # ground plinth + the curtain wall ring (front y=-1, sides x=+/-1.5, back y=+1)
    b.add(cube(1.5, 1.0, 0.03), "stone_dark", at(0.0, 0.0, 0.03))
    b.add(cube(1.5, 0.07, 0.55), "stone", at(0.0, -0.93, 0.55))      # front wall
    for s in (-1.0, 1.0):
        b.add(cube(0.07, 1.0, 0.50), "stone", at(s * 1.43, 0.0, 0.50))  # side walls
    b.add(cube(1.5, 0.07, 0.50), "stone", at(0.0, 0.93, 0.50))      # back wall

    # crenellations: front (beside gatehouse + towers), sides, back
    for mx in (-0.65, -1.35, 0.65, 1.35):
        b.add(cube(0.11, 0.06, 0.07), "stone", at(mx, -0.93, 1.135))
    for s in (-1.0, 1.0):
        for my in (-0.6, 0.0, 0.6):
            b.add(cube(0.06, 0.09, 0.06), "stone", at(s * 1.43, my, 1.03))
    for mx in (-1.2, -0.6, 0.0, 0.6, 1.2):
        b.add(cube(0.11, 0.06, 0.06), "stone", at(mx, 0.93, 1.03))

    # two flanking towers on the front face (pointed dark roofs + ember slits)
    for s in (-1.0, 1.0):
        tx = s * 1.05
        b.add(cube(0.17, 0.17, 0.65), "stone", at(tx, -0.78, 0.65))        # shaft
        b.add(cube(0.20, 0.20, 0.05), "stone_dark", at(tx, -0.78, 1.32))   # crown
        b.add(prism(0.30, 0.0, 1.37, 2.05, 4), "stone_dark",
              Matrix.Translation((tx, -0.78, 0.0)) @ rot45)                # roof
        b.add(cube(0.045, 0.02, 0.075), "ember", at(tx, -0.96, 0.92))      # slits
        b.add(cube(0.045, 0.02, 0.075), "ember", at(tx, -0.96, 0.60))

    # the gatehouse: block + crown + merlons + dark frame + wood double door
    b.add(cube(0.45, 0.12, 0.50), "stone", at(0.0, -0.90, 0.90))
    b.add(cube(0.49, 0.14, 0.05), "stone_dark", at(0.0, -0.90, 1.43))
    for mx in (-0.28, 0.0, 0.28):
        b.add(cube(0.05, 0.12, 0.05), "stone", at(mx, -0.90, 1.53))
    b.add(cube(0.47, 0.025, 0.47), "stone_dark", at(0.0, -1.01, 0.50))     # door recess
    b.add(cube(0.50, 0.025, 0.06), "stone_dark", at(0.0, -1.03, 0.97))     # arch band
    for dx in (-0.21, 0.21):                                              # double door
        b.add(cube(0.20, 0.04, 0.33), "wood", at(dx, -1.03, 0.33))
    b.add(cube(0.055, 0.03, 0.09), "ember", at(-0.60, -1.01, 0.75))        # sconces
    b.add(cube(0.055, 0.03, 0.09), "ember", at(0.60, -1.01, 0.75))

    # roof massing behind the wall: two halls with steep pitched roofs
    b.add(cube(0.50, 0.33, 0.35), "stone", at(-0.50, 0.08, 0.35))
    b.add(gable(0.53, 0.36, 0.68, 1.32), "stone_dark", at(-0.50, 0.08, 0.0))
    b.add(cube(0.50, 0.36, 0.32), "stone", at(0.52, 0.12, 0.32))
    b.add(gable(0.53, 0.39, 0.62, 1.18), "stone_dark", at(0.52, 0.12, 0.0))
    b.add(cube(0.07, 0.02, 0.08), "ember", at(-0.50, -0.26, 0.42))         # hall windows
    b.add(cube(0.07, 0.02, 0.08), "ember", at(0.52, -0.25, 0.40))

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
