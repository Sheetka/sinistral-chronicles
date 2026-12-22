"""
scripts/blender/bld_kit.py - Ticket 31b shared helpers for the gothic building
scripts (scripts/blender/bld_*.py). Mirrors the standalone bld_inn.py pattern
(D140, follows town_elcid.py): one flat-shaded mesh, grey tint slots, origin
on the ground at the centre of the footprint, +Z up (glTF turns it +Y),
1 tile = 1 unit, doorway on Blender -Y (the game's camera-facing side).

Usage from a bld_*.py script:

  import os, sys
  sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
  import bld_kit as K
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


def cube(hx, hy, hz):
    x, y, z = hx, hy, hz
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def prism(r0, r1, z0, z1, sides, cx=0.0, cy=0.0):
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


def gable(w, d, h):
    """A gable roof, ridge running along X (width): eaves at y = +-d/2, ridge y = 0."""
    v = [(-w * 0.5, -d * 0.5, 0.0), (w * 0.5, -d * 0.5, 0.0),
         (w * 0.5, d * 0.5, 0.0), (-w * 0.5, d * 0.5, 0.0),
         (-w * 0.5, 0.0, h), (w * 0.5, 0.0, h)]
    f = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)]
    return v, f


def gable_y(w, d, h):
    """A gable roof, ridge running along Y (depth): eaves at x = +-w/2, ridge x = 0."""
    v = [(-w * 0.5, -d * 0.5, 0.0), (w * 0.5, -d * 0.5, 0.0),
         (w * 0.5, d * 0.5, 0.0), (-w * 0.5, d * 0.5, 0.0),
         (0.0, -d * 0.5, h), (0.0, d * 0.5, h)]
    f = [(0, 4, 5, 3), (1, 2, 5, 4), (0, 1, 4), (2, 3, 5), (3, 2, 1, 0)]
    return v, f


def at(x, y, z, sx=1.0, sy=1.0, sz=1.0):
    return Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1.0))


class Builder(object):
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


def build_materials(slots, greys):
    mats = {}
    for name in slots:
        m = bpy.data.materials.new(name)
        g = greys[name]
        m.diffuse_color = (g, g, g, 1.0)
        mats[name] = m
    return mats


def report(out_glb, name, slots, budget):
    with open(out_glb, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"] // 3
    mats = [m["name"] for m in js.get("materials", [])]
    print("GLB %s  %.1f KB  %d tris" %
          (os.path.basename(out_glb), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], len(m["primitives"])) for m in js["meshes"]])
    print("  mats   %s" % mats)
    assert len(js["meshes"]) == 1 and js["meshes"][0]["name"] == name, "one mesh named " + name
    assert sorted(mats) == sorted(slots), "materials must be the tint slots %s" % (slots,)
    assert tris <= budget, "%d tris over the %d budget" % (tris, budget)
    assert not js.get("animations"), "a world prop carries no clips"
    print("  OK  (%d / %d tris)" % (tris, budget))
    return tris


def finish(name, builder, slots, greys, budget):
    """Export the builder to assets/models/<name>.glb and run the report."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = build_materials(slots, greys)
    builder.to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    out_glb = os.path.join(DIR, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    return report(out_glb, name, slots, budget)
