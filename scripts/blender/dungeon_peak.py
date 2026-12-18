"""
scripts/blender/dungeon_peak.py - E35-L4 "Gatekeepers" (D217 rework, 2026-12-18)
- the Sinistral Peak dungeon model.

Authoring script for assets/models/dungeon_peak.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/dungeon_peak.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/dungeon_peak.glb

What it builds (bible 14.5):
  * `dungeon_peak` - ONE flat-shaded mesh, origin on the ground at the middle of
    the portal, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: a crag
    with a dungeon mouth - two rock shoulders and a stepped ridge behind, a
    stone arch (two pillars + a heavy dark lintel + a keystone), a deep dark
    `hollow` doorway, three descending steps and a dark brazier stand with an
    `ember` coal bed on each side - 2.12 u wide x 2.10 u tall (the 2-tile portal
    is 2 u wide; the shipped 2D art is 2.17 x 1.67 u)
  * named materials = the renderer's tint slots: `stone` - `stone_dark` -
    `ember` - `hollow` (the game swaps every material by name for the palette
    colour)

Blender axes: X = the dungeon's LEFT, -Y = its FRONT, +Z = up.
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
OUT_GLB = os.path.join(DIR, "dungeon_peak.glb")

NAME = "dungeon_peak"
SLOTS = ("stone", "stone_dark", "ember", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "ember": 0.86, "hollow": 0.10}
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


def taper(cx, cy, z0, z1, bot, top, dx0=0.0, dx1=0.0, dy0=0.0, dy1=0.0):
    """A box whose bottom half-size is `bot` (hx, hy) and top is `top`,
    centred on (cx + dx, cy + dy) at each end - a brazier bowl / rough block."""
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


# --- the dungeon ---------------------------------------------------------------
def build_dungeon():
    """A rocky crag, a stone arch around a dark mouth, steps and two braziers."""
    b = Builder(NAME)
    b.add(cube(0.34, 0.24, 0.90), "stone", at(-0.72, 0.06, 0.90))        # rock shoulder L
    b.add(cube(0.34, 0.24, 0.90), "stone", at(0.72, 0.06, 0.90))         # rock shoulder R
    b.add(cube(0.44, 0.18, 0.74), "stone", at(0.0, 0.16, 0.74))          # the cliff behind
    b.add(cube(0.84, 0.20, 0.24), "stone", at(0.0, 0.10, 1.72))          # the ridge
    b.add(cube(0.30, 0.16, 0.12), "stone_dark", at(-0.34, 0.12, 1.98))   # crag steps
    b.add(cube(0.22, 0.16, 0.10), "stone", at(0.40, 0.12, 1.94))
    # the arch frame: two pillars, a heavy dark lintel and a proud keystone
    for s in (-1.0, 1.0):
        b.add(cube(0.10, 0.20, 0.52), "stone", at(s * 0.32, -0.06, 0.52))
    b.add(cube(0.50, 0.22, 0.12), "stone_dark", at(0.0, -0.06, 1.16))
    b.add(cube(0.09, 0.24, 0.11), "stone", at(0.0, -0.08, 1.17))
    # the mouth: a dark opening between the pillars, right up to the lintel
    b.add(cube(0.22, 0.03, 0.50), "hollow", at(0.0, -0.20, 0.50))
    b.add(cube(0.15, 0.03, 0.04), "hollow", at(0.0, -0.20, 0.99))
    # three steps down into the dark
    b.add(cube(0.24, 0.10, 0.045), "stone_dark", at(0.0, -0.30, 0.045))
    b.add(cube(0.20, 0.09, 0.030), "stone_dark", at(0.0, -0.42, 0.030))
    b.add(cube(0.16, 0.08, 0.015), "stone_dark", at(0.0, -0.53, 0.015))
    # the braziers: dark stand + widening bowl + an ember coal bed
    for s in (-1.0, 1.0):
        bx, by = s * 0.50, -0.36
        b.add(cube(0.05, 0.05, 0.33), "stone_dark", at(bx, by, 0.33))
        b.add(taper(bx, by, 0.66, 0.80, (0.07, 0.07), (0.14, 0.14)), "stone_dark")
        b.add(cube(0.11, 0.11, 0.03), "ember", at(bx, by, 0.785))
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
    build_dungeon().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()
