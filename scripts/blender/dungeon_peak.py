"""
scripts/blender/dungeon_peak.py - E35-L4 "Gatekeepers" (D217 rework, 2026-12-18)
- the Sinistral Peak dungeon model.

Authoring script for assets/models/dungeon_peak.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/dungeon_peak.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/dungeon_peak.glb

What it builds (bible 14.5, v2 2026-12-28 - the 3x2 redesign):
  * `dungeon_peak` - ONE flat-shaded mesh, origin on the ground at the middle
    of the portal, +Z up (the glTF exporter turns it +Y), 1 tile = 1 unit: a
    3.0 u wide x 2.0 u deep obsidian crag filling the portal block - a broad
    stepped plinth, two rock shoulders and the cliff massif behind, a carved
    crypt arch (two pillars + a heavy dark lintel + a proud keystone + arch
    shoulders), a deep dark `hollow` mouth, a wide four-step descending stair,
    two brazier stands with `ember` coal beds, glowing ember veins in the rock
    and a RUINED SPIRE CROWN rising behind the arch (the tower the dungeon
    climbs to) - the whole crag ~2.9 u tall, plus the floating ember sigil
    (diamond + two motes) hovering above the broken crown to ~3.44 u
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
    """The 3x2 crag: plinth + massif + crypt arch + stair + braziers + ruined spire."""
    b = Builder(NAME)
    # the crag base: a broad stepped plinth filling the 3.0 x 2.0 footprint
    b.add(taper(0.0, 0.10, 0.0, 0.45, (1.42, 0.90), (1.30, 0.82)), "stone_dark")
    b.add(taper(0.0, 0.15, 0.45, 0.80, (1.30, 0.82), (1.16, 0.72)), "stone")
    # the massif: two rock shoulders + the cliff behind the arch
    b.add(taper(-1.02, 0.10, 0.0, 1.30, (0.46, 0.46), (0.20, 0.26), dx1=0.05), "stone")
    b.add(taper(1.02, 0.10, 0.0, 1.18, (0.46, 0.46), (0.22, 0.24), dx1=-0.04), "stone")
    b.add(taper(0.0, 0.42, 0.0, 1.62, (0.92, 0.55), (0.52, 0.34)), "stone")
    b.add(cube(0.62, 0.20, 0.20), "stone_dark", at(0.0, 0.42, 1.72))      # the ridge crest
    b.add(cube(0.26, 0.16, 0.12), "stone_dark", at(-0.36, 0.36, 1.84))    # crag step L
    b.add(cube(0.20, 0.14, 0.10), "stone", at(0.38, 0.34, 1.80))          # crag step R
    # ember veins glowing in the rock
    b.add(cube(0.16, 0.03, 0.035), "ember", at(-0.72, -0.28, 0.86))
    b.add(cube(0.12, 0.03, 0.03), "ember", at(0.78, -0.30, 0.66))
    # the ruined spire crown: the tower the dungeon climbs to
    b.add(taper(-0.06, 0.55, 1.55, 2.20, (0.30, 0.22), (0.25, 0.19)), "stone_dark")
    b.add(taper(-0.08, 0.60, 2.20, 2.86, (0.25, 0.19), (0.17, 0.13)), "stone")
    b.add(cube(0.16, 0.12, 0.09), "stone_dark", at(-0.16, 0.62, 2.94))    # broken top L
    b.add(cube(0.10, 0.10, 0.07), "stone_dark", at(0.02, 0.58, 3.02))     # broken top R
    b.add(cube(0.025, 0.03, 0.10), "hollow", at(-0.08, 0.42, 2.52))       # window slit
    # the crypt arch: two pillars, a heavy dark lintel, a proud keystone
    for s in (-1.0, 1.0):
        b.add(taper(s * 0.48, -0.30, 0.0, 1.05, (0.13, 0.15), (0.11, 0.13), dx1=-s * 0.02), "stone")
    b.add(cube(0.64, 0.17, 0.15), "stone_dark", at(0.0, -0.30, 1.12))     # the lintel
    b.add(cube(0.11, 0.19, 0.14), "stone", at(0.0, -0.32, 1.14))          # the keystone
    b.add(cube(0.20, 0.15, 0.11), "stone", at(-0.30, -0.30, 1.02))        # arch shoulder L
    b.add(cube(0.20, 0.15, 0.11), "stone", at(0.30, -0.30, 1.02))         # arch shoulder R
    # the mouth: a tall dark opening between the pillars, right up to the lintel
    b.add(cube(0.36, 0.04, 0.62), "hollow", at(0.0, -0.42, 0.33))
    b.add(cube(0.28, 0.04, 0.06), "hollow", at(0.0, -0.42, 0.67))
    # the broad stair: four steps down into the dark
    b.add(cube(0.62, 0.09, 0.10), "stone_dark", at(0.0, -0.58, 0.05))
    b.add(cube(0.54, 0.08, 0.08), "stone_dark", at(0.0, -0.70, 0.04))
    b.add(cube(0.46, 0.075, 0.06), "stone_dark", at(0.0, -0.81, 0.03))
    b.add(cube(0.40, 0.07, 0.04), "stone_dark", at(0.0, -0.91, 0.02))
    # the braziers: dark stand + widening bowl + an ember coal bed
    for s in (-1.0, 1.0):
        bx, by = s * 0.88, -0.72
        b.add(cube(0.05, 0.05, 0.32), "stone_dark", at(bx, by, 0.32))
        b.add(taper(bx, by, 0.64, 0.80, (0.07, 0.07), (0.14, 0.14)), "stone_dark")
        b.add(cube(0.11, 0.11, 0.03), "ember", at(bx, by, 0.79))
    # the floating sigil above the broken crown: an ember diamond + two motes
    b.add(taper(0.0, 0.60, 3.10, 3.26, (0.03, 0.02), (0.13, 0.09)), "ember")
    b.add(taper(0.0, 0.60, 3.26, 3.42, (0.13, 0.09), (0.02, 0.015)), "ember")
    b.add(cube(0.035, 0.035, 0.045), "ember", at(-0.24, 0.60, 3.18))
    b.add(cube(0.03, 0.03, 0.04), "ember", at(0.26, 0.60, 3.30))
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
