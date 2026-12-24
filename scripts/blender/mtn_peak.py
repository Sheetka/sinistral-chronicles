"""
scripts/blender/mtn_peak.py - T70 High Peaks - the mountain peak.

Authoring script for assets/models/mtn_peak.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/mtn_peak.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/mtn_peak.glb

What it builds:
  * `mtn_peak` - ONE flat-shaded mesh, origin at the foot of the peak,
    +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: a 3-tier
    jagged faceted spire (base tier, mid tier, apex cone) plus a shoulder
    spur, ~1.6 u wide / ~2.5 u tall
  * named materials = the renderer's tint slots: `peak` - `peak_light`
    (the game swaps every material by name for the palette colour)

Blender axes: X = the peak's LEFT, -Y = its FRONT, +Z = up.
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
OUT_GLB = os.path.join(DIR, "mtn_peak.glb")

NAME = "mtn_peak"
SLOTS = ("peak", "peak_light")
SLOT_GREY = {"peak": 0.26, "peak_light": 0.55}
TRI_BUDGET = 260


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


def build_mountain_v2():
    """3-tier jagged spire + shoulder spur.
    Base: wide 6-sided prism, z=0..0.8
    Middle: narrower 6-sided pyramid, z=0.75..1.7
    Top: sharp icosphere at z=1.65, radius 0.25
    Shoulder spur: small outcrop on side, from base rising halfway
    """
    b = Builder(NAME)

    # Base foundation: wide 6-sided prism, z=0..0.8
    b.add(prism(0.70, 0.0, 0.00, 0.80, 6), "peak")

    # Middle tier: narrower 6-sided pyramid, z=0.75..1.7
    b.add(prism(0.40, 0.0, 0.75, 1.70, 6), "peak")

    # Top: sharp icosphere sitting on the pyramid, z=1.65..~2.1
    v_sphere, f_sphere = ball(0.25, 1)
    v_off = [(x, y, z + 1.65) for (x, y, z) in v_sphere]
    b.add((v_off, f_sphere), "peak_light")

    # Shoulder spur: small outcrop on side, from base rising halfway
    v_spur = [(0.6, 0.3, 0.0), (0.8, 0.5, 0.0), (0.8, 0.5, 1.0), (0.6, 0.3, 1.0),
              (0.4, 0.3, 0.0), (0.5, 0.5, 0.0), (0.5, 0.5, 1.0), (0.4, 0.3, 1.0)]
    f_spur = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 5), (0, 1, 2, 3)]
    b.add((v_spur, f_spur), "peak_light")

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
    build_mountain_v2().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()

