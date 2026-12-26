"""
scripts/blender/rock_boulder.py - E35-L4 layer B - the highland boulder
(D140 - D121).

Authoring script for assets/models/rock_boulder.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/rock_boulder.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/rock_boulder.glb

What it builds (bible 14.5):
  * `rock_boulder` - ONE flat-shaded mesh, origin on the ground under the
    biggest rock, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: a
    cluster of 4 faceted icospheres, ~0.9 u wide / ~0.5 u tall, the bottoms
    sunk ~0.09 u so the rock sits INTO the highland plateau
  * named materials = the renderer's tint slots: `rock` - `rock_light`
    (the game swaps every material by name for the palette colour)

Blender axes: X = the rock's LEFT, -Y = its FRONT, +Z = up.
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
OUT_GLB = os.path.join(DIR, "rock_boulder.glb")

if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bevel  # T0101 - 1-segment bevel + smooth normals

# T0101: the boulder is four icospheres (41.8-degree facets, no 90-degree box
# corners) - a geometry chamfer on 120 sphere edges would cost ~5x the tris
# for the same silhouette, so this one runs the smooth + weighted-normal half
# only (width 0) and stays at the 150-tri budget.
BEVEL_WIDTH = 0.0
BEVEL_ANGLE = 45.0

NAME = "rock_boulder"
SLOTS = ("rock", "rock_light")
SLOT_GREY = {"rock": 0.40, "rock_light": 0.62}
TRI_BUDGET = 150


# --- primitives: (verts, faces) with outward winding -------------------------
def box(x0, x1, y0, y1, z0, z1):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def ball(r, subdiv=1):
    """A low-poly icosphere (subdiv 1 = 20 tris -> the faceted rock)."""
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


# --- the boulder -------------------------------------------------------------
def build_boulder():
    """Four squashed icospheres: the big `rock` body, a `rock_light` shoulder,
    a small dark foot and a light chip — chunky, never round."""
    b = Builder(NAME)
    b.add(ball(0.40, 1), "rock", at(0.00, 0.00, 0.20, 1.12, 1.00, 0.72))   # main body
    b.add(ball(0.26, 1), "rock_light", at(0.30, 0.16, 0.13, 1.00, 0.95, 0.78))
    b.add(ball(0.19, 1), "rock", at(-0.30, -0.10, 0.10, 1.05, 0.92, 0.80))
    b.add(ball(0.14, 1), "rock_light", at(-0.08, 0.30, 0.06, 1.00, 0.96, 0.82))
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
    obj = build_boulder().to_object(mats)
    bevel.soften(obj, width=BEVEL_WIDTH, angle=BEVEL_ANGLE)   # T0101
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()

