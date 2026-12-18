"""
scripts/blender/rift_gate.py - E35-L4 "Gatekeepers" - the Phenomenon Gate
(D140 - D217).

Authoring script for assets/models/rift_gate.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/rift_gate.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/rift_gate.glb

What it builds (bible 14.5):
  * `rift_gate` - ONE flat-shaded mesh, origin on the ground at the middle of
    the 2-tile portal, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit:
    a broken stone ring - 9 of 10 chunky ring segments (the upper-right one is
    missing, so it reads as broken), a dark base slab with two stone feet and a
    centre pedestal, a small fallen fragment on the ground, and a cold glow
    plate (an 8-sided `rift` disc with a raised inner boss) inside the ring -
    1.86 u wide x 1.99 u tall (the 2-tile portal is 2 u wide)
  * named materials = the renderer's tint slots: `stone` - `stone_dark` -
    `rift` (the game swaps every material by name for the palette colour)

Blender axes: X = the gate's LEFT, -Y = its FRONT, +Z = up.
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
OUT_GLB = os.path.join(DIR, "rift_gate.glb")

NAME = "rift_gate"
SLOTS = ("stone", "stone_dark", "rift")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "rift": 0.88}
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


def at(x, y, z, sx=1.0, sy=1.0, sz=1.0, ry=0.0):
    """Translate + scale (+ an optional rotation about the Y axis, in degrees)."""
    m = Matrix.Translation((x, y, z))
    if ry:
        m = m @ Matrix.Rotation(math.radians(ry), 4, "Y")
    return m @ Matrix.Diagonal((sx, sy, sz, 1.0))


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


# --- the gate ------------------------------------------------------------------
def build_gate():
    """A broken stone ring (9 of 10 segments) + a cold glow plate."""
    b = Builder(NAME)
    zc, R = 1.06, 0.78
    for k in range(10):
        if k == 4:
            continue                       # the break - the upper-right segment is gone
        th = math.radians(-90.0 + 36.0 * k)
        x = R * math.cos(th)
        z = zc + R * math.sin(th)
        b.add(cube(0.19, 0.16, 0.15), "stone",
              at(x, 0.0, z, ry=-(math.degrees(th) + 90.0)))
    b.add(cube(0.68, 0.22, 0.05), "stone_dark", at(0.0, 0.0, 0.05))          # base slab
    for s in (-1.0, 1.0):
        b.add(cube(0.16, 0.16, 0.16), "stone", at(s * 0.40, 0.0, 0.16))      # feet
    b.add(cube(0.16, 0.16, 0.09), "stone_dark", at(0.0, 0.0, 0.09))          # pedestal
    b.add(cube(0.14, 0.10, 0.08), "stone", at(-0.74, -0.20, 0.08, ry=18.0))  # fallen shard
    # the cold glow: an 8-sided plate standing in the ring plane + a raised boss
    lie = Matrix.Rotation(math.radians(90.0), 4, "X")
    b.add(prism(0.56, 0.56, 0.0, 0.08, 8), "rift",
          Matrix.Translation((0.0, 0.04, zc)) @ lie)
    b.add(prism(0.30, 0.30, 0.0, 0.04, 8), "rift",
          Matrix.Translation((0.0, -0.04, zc)) @ lie)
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
    build_gate().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()
