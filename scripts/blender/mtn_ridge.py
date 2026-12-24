"""
scripts/blender/mtn_ridge.py - T70 High Peaks - the mountain ridge run.

Authoring script for assets/models/mtn_ridge.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/mtn_ridge.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/mtn_ridge.glb

What it builds:
  * `mtn_ridge` - ONE flat-shaded mesh, origin at the foot of the ridge,
    +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: three peaks
    along X with different heights, ~2.2 u wide / ~1.1 u deep / ~2.1 u tall
  * named materials = the renderer's tint slots: `peak` - `peak_light`

Blender axes: X = the ridge's LEFT, -Y = its FRONT, +Z = up.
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
OUT_GLB = os.path.join(DIR, "mtn_ridge.glb")

NAME = "mtn_ridge"
SLOTS = ("peak", "peak_light")
SLOT_GREY = {"peak": 0.26, "peak_light": 0.55}
TRI_BUDGET = 300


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
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        obj = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(obj)
        return obj


def build_ridge():
    """Three peaks along X: heights 1.5, 2.1, 1.3, each a 5-sided cone."""
    b = Builder(NAME)

    # main peak: tallest, at x=0.0
    b.add(prism(0.52, 0.0, 0.00, 2.10, 5, cx=0.0, cy=0.0), "peak")

    # left shoulder: mid, at x=-0.75
    b.add(prism(0.40, 0.0, 0.00, 1.50, 5, cx=-0.75, cy=0.05), "peak")

    # right shoulder: shortest, at x=0.75
    b.add(prism(0.38, 0.0, 0.00, 1.30, 5, cx=0.75, cy=-0.05), "peak_light")

    # shoulder spur on front-right for silhouette interest
    b.add(prism(0.18, 0.0, 0.00, 0.60, 5, cx=0.45, cy=-0.45), "peak_light")

    return b


def build_materials():
    mats = {}
    for name in SLOTS:
        m = bpy.data.materials.new(name)
        g = SLOT_GREY[name]
        m.diffuse_color = (g, g, g, 1.0)
        mats[name] = m
    return mats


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
    build_ridge().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()

