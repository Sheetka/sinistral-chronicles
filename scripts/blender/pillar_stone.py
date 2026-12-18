"""
scripts/blender/pillar_stone.py - E35-L4 layer B - the ruins pillar (D140 - D121).

Authoring script for assets/models/pillar_stone.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/pillar_stone.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/pillar_stone.glb

What it builds (bible 14.5):
  * `pillar_stone` - ONE flat-shaded mesh, origin at the centre of the plinth's
    footprint, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: a
    2-step plinth, an 8-sided shaft with two darker bands, a square capital
    and a slanted broken stump on top - 1.70 u tall (the height the L4
    placeholder box used), 0.52 u wide
  * named materials = the renderer's tint slots: `stone` - `stone_dark`
    (the game swaps every material by name for the palette colour)

Blender axes: X = the pillar's LEFT, -Y = its FRONT, +Z = up.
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
OUT_GLB = os.path.join(DIR, "pillar_stone.glb")

NAME = "pillar_stone"
SLOTS = ("stone", "stone_dark")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30}
TRI_BUDGET = 200


# --- primitives: (verts, faces) with outward winding -------------------------
def box(x0, x1, y0, y1, z0, z1):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def taper(cx, cy, z0, z1, bot, top, dx0=0.0, dx1=0.0, dy0=0.0, dy1=0.0):
    """A box whose bottom half-size is `bot` (hx, hy) and top is `top`,
    centred on (cx + dx, cy + dy) at each end - the slanted broken stump."""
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


# --- the pillar --------------------------------------------------------------
def build_pillar():
    """Plinth (2 steps) + 8-sided shaft with a dark base / top band + a square
    capital + a slanted `stone` stump that reads as a broken top (1.70 u)."""
    b = Builder(NAME)
    b.add(box(-0.26, 0.26, -0.26, 0.26, 0.00, 0.20), "stone_dark")   # plinth
    b.add(box(-0.21, 0.21, -0.21, 0.21, 0.20, 0.34), "stone")        # step
    b.add(prism(0.175, 0.175, 0.34, 0.42, 8), "stone_dark")          # base band
    b.add(prism(0.165, 0.150, 0.42, 1.34, 8), "stone")               # shaft
    b.add(prism(0.176, 0.176, 1.30, 1.38, 8), "stone_dark")          # top band
    b.add(box(-0.22, 0.22, -0.22, 0.22, 1.38, 1.52), "stone_dark")   # capital
    b.add(taper(0.0, 0.0, 1.52, 1.70, (0.185, 0.185), (0.130, 0.090),
                dx1=0.02, dy1=0.01), "stone")                        # broken stump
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
    build_pillar().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()

