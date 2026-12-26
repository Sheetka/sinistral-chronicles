"""
scripts/blender/tree_oak.py - E35-L4 layer B - the woodland oak (D140 - D121).

Authoring script for assets/models/tree_oak.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/tree_oak.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/tree_oak.glb

What it builds (bible 14.5):
  * `tree_oak` - ONE flat-shaded mesh, origin at the foot of the trunk,
    +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: a 6-sided trunk
    with a root flare and a 5-blob chunky crown, ~2.5 u tall / ~1.6 u wide
  * named materials = the renderer's tint slots: `bark` - `leaf` -
    `leaf_dark` (the game swaps every material by name for the palette
    colour, so the GLB only carries the NAME + a neutral grey)

Blender axes: X = the tree's LEFT, -Y = its FRONT, +Z = up.
"""

import json
import math
import os
import struct
import sys

import bpy
import bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(DIR, "tree_oak.glb")

if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bevel  # T0101 - 1-segment bevel + smooth normals

# T0101: 50 deg chamfers the 60-degree hex trunk sides + the 90-degree caps and
# leaves the 41.8-degree crown facets alone.  1 tile = 1 unit -> 2 cm chamfer.
BEVEL_WIDTH = 0.020
BEVEL_ANGLE = 50.0

NAME = "tree_oak"
SLOTS = ("bark", "leaf", "leaf_dark")
SLOT_GREY = {"bark": 0.26, "leaf": 0.42, "leaf_dark": 0.30}
TRI_BUDGET = 300


# --- primitives: (verts, faces) with outward winding -------------------------
def box(x0, x1, y0, y1, z0, z1):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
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


def ball(r, subdiv=1):
    """A low-poly icosphere (subdiv 1 = 20 tris -> the faceted leaf blob)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    bm.verts.index_update()
    v = [tuple(p.co) for p in bm.verts]
    f = [tuple(p.index for p in fc.verts) for fc in bm.faces]
    bm.free()
    return v, f


def at(x, y, z, sx=1.0, sy=1.0, sz=1.0):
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


# --- the oak -----------------------------------------------------------------
def build_tree():
    """Trunk + root flare in `bark`; five faceted blobs in `leaf` / `leaf_dark`
    so the crown reads chunky under the 6-step toon light. Origin at the foot."""
    b = Builder(NAME)
    b.add(prism(0.175, 0.115, 0.000, 0.180, 6), "bark")            # root flare
    b.add(prism(0.115, 0.075, 0.150, 1.050, 6), "bark")            # trunk
    b.add(ball(0.78, 1), "leaf", at(0.00, 0.00, 1.58, 1.00, 1.00, 0.80))   # main crown
    b.add(ball(0.50, 1), "leaf_dark", at(-0.50, 0.08, 1.24, 1.00, 0.98, 0.88))
    b.add(ball(0.46, 1), "leaf_dark", at(0.52, -0.06, 1.30, 0.98, 1.00, 0.90))
    b.add(ball(0.46, 1), "leaf", at(0.06, 0.10, 2.02, 1.00, 0.96, 0.92))   # top
    b.add(ball(0.34, 1), "leaf", at(-0.18, -0.30, 1.72, 1.00, 0.94, 0.90))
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
    obj = build_tree().to_object(mats)
    bevel.soften(obj, width=BEVEL_WIDTH, angle=BEVEL_ANGLE)   # T0101
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()

