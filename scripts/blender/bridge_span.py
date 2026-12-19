"""
scripts/blender/bridge_span.py - E69 "Grounded Stone" - the bridge span (D226),
rebuilt for the Patch #2 trim split (D237).

Authoring script for assets/models/bridge_span.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bridge_span.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/bridge_span.glb

What it builds (D226, bible 14.5 · D237 the trim split): ONE GLB, SEVEN
flat-shaded nodes, origin at the centre of the tile's top face (z = 0 is the
road tile's own top, +Z up, glTF turns it +Y), 1 tile = 1 unit:

  * `bridge_span`        the deck - a 1 x 1 u top cap whose surface sits +0.06 u
    proud of the road (`stone`) on a chamfered underside dropping 0.32 u toward
    the water (`stone_dark`)
  * `rail_w` / `rail_e`  the two timber rails (`wood`) along the walk axis, one
    per side, 0.07 u wide, 0.20-0.27 u up, running the FULL tile length so two
    neighbouring spans' rails meet flush once the interior posts are culled
  * `post_wn` / `post_ws` / `post_en` / `post_es`  the four capped corner posts
    (0.07 u square, 0.44 u tall: `stone_dark` shaft + `stone` cap)

Why the pieces are separate nodes (D237): a multi-tile crossing keeps only its
OUTER rails and its corner posts. sceneWorld.js gives every bridge prop a
`rails` mask (w / e = the rail sides, n / s = the walk ends) and world3d.js
hides the trims the mask drops - the 2 x 2 west bridge keeps 2 rails + 4 corner
posts, the 4-tile east causeway 2 rails + 4 end posts. Every piece shares the
same origin and axes, so hiding one never moves the others.

Named materials = the renderer's tint slots: `stone` (deck top + post caps) -
`stone_dark` (underside + post shafts) - `wood` (the two rails).

Axes (glTF / three.js): X = the rail-to-rail axis (w = -X, e = +X), Z = the
walk axis (n = -Z, s = +Z). Blender's +Y becomes glTF -Z, so Blender +Y is the
`n` (north) end of the span.
"""

import json
import math
import os
import struct

import bpy
import bmesh
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(DIR, "bridge_span.glb")

NAME = "bridge_span"
TRIMS = ("rail_w", "rail_e", "post_wn", "post_ws", "post_en", "post_es")
PARTS = (NAME,) + TRIMS
SLOTS = ("stone", "stone_dark", "wood")
SLOT_GREY = {"stone": 0.52, "stone_dark": 0.30, "wood": 0.40}
TRI_BUDGET = 400


# --- primitives: (verts, faces) with outward winding -------------------------
def box(x0, x1, y0, y1, z0, z1):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def taper(x0, x1, y0, y1, z0, tx, ty, z1, cx=0.0, cy=0.0):
    """A box at z0 (half-sizes from x0..x1 / y0..y1) narrowing to half-size
    (tx, ty) centred on (cx, cy) at z1 - the chamfered slab / post caps."""
    bx = (x1 - x0) * 0.5
    by = (y1 - y0) * 0.5
    mx, my = (x0 + x1) * 0.5, (y0 + y1) * 0.5
    v = [(mx - bx, my - by, z0), (mx + bx, my - by, z0),
         (mx + bx, my + by, z0), (mx - bx, my + by, z0),
         (cx - tx, cy - ty, z1), (cx + tx, cy - ty, z1),
         (cx + tx, cy + ty, z1), (cx - tx, cy + ty, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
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




# --- the span ----------------------------------------------------------------
def build_parts():
    """The deck + the six trim nodes. Returns [(Builder, ...)] in PARTS order.
    Blender +Y = the `n` end (glTF -Z); Blender +X = the `e` rail side."""
    parts = []

    # the deck: the top cap (its top face is the walking surface) + a chamfered
    # underside slab that narrows down toward the water
    deck = Builder(NAME)
    deck.add(box(-0.50, 0.50, -0.50, 0.50, 0.00, 0.06), "stone")
    deck.add(taper(-0.50, 0.50, -0.50, 0.50, -0.32, 0.40, 0.40, 0.00), "stone_dark")
    parts.append(deck)

    # the two timber rails: the FULL tile length (Blender y -0.50..0.50) so the
    # rails of two adjacent spans butt together when the interior posts are culled
    rail_w = Builder("rail_w")
    rail_w.add(box(-0.455, -0.385, -0.50, 0.50, 0.20, 0.27), "wood")
    parts.append(rail_w)
    rail_e = Builder("rail_e")
    rail_e.add(box(0.385, 0.455, -0.50, 0.50, 0.20, 0.27), "wood")
    parts.append(rail_e)

    # the four corner posts: (node name, Blender x, Blender y) - Blender y > 0
    # is the `n` end, x < 0 the `w` side (see the header's axis note)
    posts = (("post_wn", -0.42, 0.42), ("post_ws", -0.42, -0.42),
             ("post_en", 0.42, 0.42), ("post_es", 0.42, -0.42))
    for name, sx, sy in posts:
        b = Builder(name)
        b.add(box(sx - 0.07, sx + 0.07, sy - 0.07, sy + 0.07, 0.06, 0.36), "stone_dark")
        b.add(taper(sx - 0.085, sx + 0.085, sy - 0.085, sy + 0.085, 0.36,
                    0.03, 0.03, 0.44, cx=sx, cy=sy), "stone")
        parts.append(b)
    return parts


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
    names = [m["name"] for m in js["meshes"]]
    nodes = [n.get("name", "") for n in js.get("nodes", [])]
    print("GLB %s  %.1f KB  %d tris" %
          (os.path.basename(OUT_GLB), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], len(m["primitives"])) for m in js["meshes"]])
    print("  mats   %s" % mats)
    # D237: the deck + the six trim nodes, each its own node so the renderer can
    # hide one (world3d.js reads the node names: rail_w / rail_e / post_wn / ...)
    assert sorted(names) == sorted(PARTS), "the 7 parts %s, got %s" % (PARTS, names)
    assert all(p in nodes for p in TRIMS) and NAME in nodes, "every part needs its own node: %s" % nodes
    assert sorted(mats) == sorted(SLOTS), "materials must be the tint slots %s" % (SLOTS,)
    assert tris <= TRI_BUDGET, "%d tris over the %d budget" % (tris, TRI_BUDGET)
    assert not js.get("animations"), "a world prop carries no clips"
    print("  OK  (%d / %d tris, %d nodes)" % (tris, TRI_BUDGET, len(names)))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = build_materials()
    for builder in build_parts():
        builder.to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()
