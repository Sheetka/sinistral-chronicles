"""
scripts/blender/grove_woods.py - E35-L4 "Gatekeepers" (D217 rework, 2026-12-18)
- the Whispering Woods grove model.

Authoring script for assets/models/grove_woods.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/grove_woods.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/grove_woods.glb

What it builds (bible 14.5):
  * `grove_woods` - ONE flat-shaded mesh, origin on the ground at the middle of
    the grove, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: a special
    wood - one great elder tree (a flared trunk with three roots, four faceted
    canopy lobes in the cool grove greens, a dark `hollow` at the base and three
    floating `wisp` motes) flanked by two younger leaning teal-leaved trees -
    2.23 u wide x 2.40 u tall (the 2-tile portal is 2 u wide; the shipped 2D
    art is 2.17 x 1.83 u)
  * named materials = the renderer's tint slots: `bark` - `grove_leaf` -
    `grove_leaf_dark` - `hollow` - `wisp` (the game swaps every material by
    name for the palette colour; the cooler grove greens are what set this
    tile apart from the ordinary `tree_oak` canopies)

Blender axes: X = the grove's LEFT, -Y = its FRONT, +Z = up.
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
OUT_GLB = os.path.join(DIR, "grove_woods.glb")

NAME = "grove_woods"
SLOTS = ("bark", "grove_leaf", "grove_leaf_dark", "hollow", "wisp")
SLOT_GREY = {"bark": 0.40, "grove_leaf": 0.58, "grove_leaf_dark": 0.34, "hollow": 0.10, "wisp": 0.90}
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


def ball(r, subdiv=1):
    """A low-poly icosphere (subdiv 1 = 20 tris -> a faceted canopy lobe)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    bm.verts.index_update()
    v = [tuple(p.co) for p in bm.verts]
    f = [tuple(p.index for p in fc.verts) for fc in bm.faces]
    bm.free()
    return v, f


def taper(cx, cy, z0, z1, bot, top, dx0=0.0, dx1=0.0, dy0=0.0, dy1=0.0):
    """A box whose bottom half-size is `bot` (hx, hy) and top is `top`,
    centred on (cx + dx, cy + dy) at each end - a flaring / leaning trunk."""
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


# --- the grove -----------------------------------------------------------------
def build_grove():
    """One great elder tree + a dark hollow + three wisps, flanked by two saplings."""
    b = Builder(NAME)
    # the elder: a flared trunk with three roots
    b.add(taper(0.0, 0.0, 0.0, 1.15, (0.27, 0.24), (0.17, 0.16)), "bark")
    b.add(cube(0.10, 0.14, 0.06), "bark", at(-0.30, -0.05, 0.06))
    b.add(cube(0.10, 0.14, 0.06), "bark", at(0.30, -0.05, 0.06))
    b.add(cube(0.14, 0.09, 0.06), "bark", at(0.0, 0.24, 0.06))
    # its canopy: four faceted lobes in the cool grove greens
    b.add(ball(0.52), "grove_leaf", at(0.0, 0.0, 1.72, 1.15, 1.05, 0.85))
    b.add(ball(0.36), "grove_leaf_dark", at(-0.44, 0.02, 1.52, 1.0, 1.0, 0.90))
    b.add(ball(0.36), "grove_leaf_dark", at(0.44, 0.02, 1.52, 1.0, 1.0, 0.90))
    b.add(ball(0.28), "grove_leaf", at(0.05, 0.0, 2.16, 1.0, 1.0, 0.85))
    # the hollow: a dark mouth at the base, with an arched head
    b.add(cube(0.11, 0.03, 0.15), "hollow", at(0.0, -0.20, 0.52))
    b.add(cube(0.07, 0.03, 0.05), "hollow", at(0.0, -0.20, 0.64))
    # the wisps that give the wood its name: three floating motes
    b.add(cube(0.05, 0.05, 0.07), "wisp", at(-0.24, -0.34, 1.02))
    b.add(cube(0.05, 0.05, 0.07), "wisp", at(0.24, -0.34, 1.02))
    b.add(cube(0.035, 0.035, 0.05), "wisp", at(-0.12, -0.30, 1.24))
    # the two younger trees that flank it
    for s in (-1.0, 1.0):
        b.add(taper(s * 0.88, 0.02, 0.0, 0.95, (0.13, 0.12), (0.09, 0.085),
                    dx1=-s * 0.06), "bark")
        b.add(ball(0.30), "grove_leaf", at(s * 0.80, 0.02, 1.20, 1.05, 1.0, 0.90))
        b.add(ball(0.22), "grove_leaf_dark", at(s * 0.72, 0.04, 1.50, 1.0, 1.0, 0.85))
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
    build_grove().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()
