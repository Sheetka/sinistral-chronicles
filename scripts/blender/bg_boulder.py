"""
scripts/blender/bg_boulder.py - T0135 - battlefield midground silhouette:
the angular rock mass (bg_boulder).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_boulder.py

  node scripts/convert-3d-model.js assets/models/bg_boulder.glb

A craggy battlefield boulder for the T0084 battle-cyclorama parallax band
(bible 14.5 / 14.10): ONE flat-shaded mesh, origin at the ground contact,
+Z up (glTF turns it +Y), 1 tile = 1 unit, ~1.4 u wide x ~0.85 u tall -
subdiv-1 icosphere blobs (20 tris, fully faceted - the rock_boulder
precedent) plus wedge shards, bottoms sunk ~0.08 u into the band so the
mass reads as one angular silhouette, never round.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

import bpy
import bmesh
from mathutils import Matrix

NAME = "bg_boulder"
SLOTS = ("rock", "rock_light")
SLOT_GREY = {"rock": 0.40, "rock_light": 0.62}
TRI_BUDGET = 300
TRI_FLOOR = 150


def rock(r, subdiv=1):
    """A low-poly icosphere (subdiv 1 = 20 tris, the chunky facet read)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    bm.verts.index_update()
    v = [tuple(p.co) for p in bm.verts]
    f = [tuple(p.index for p in fc.verts) for fc in bm.faces]
    bm.free()
    return v, f


def at(x, y, z, sx=1.0, sy=1.0, sz=1.0):
    return Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1.0))


def rot_y(deg):
    import math
    return Matrix.Rotation(math.radians(deg), 4, "Y")


def place(x, y, z, ry=0.0, sx=1.0, sy=1.0, sz=1.0):
    m = Matrix.Translation((x, y, z))
    if ry:
        m = m @ rot_y(ry)
    return m @ Matrix.Diagonal((sx, sy, sz, 1.0))


def build():
    b = K.Builder(NAME)
    # 0) the main mass + the big shoulder (sunk 0.08 into the band)
    b.add(rock(0.55), "rock", place(0.00, 0.00, 0.28, ry=12.0, sx=1.25, sy=1.00, sz=0.68))
    b.add(rock(0.38), "rock", place(-0.44, 0.14, 0.20, ry=-30.0, sx=1.10, sy=0.95, sz=0.75))
    # 1) the lit plane + the shoulder chips
    b.add(rock(0.34), "rock_light", place(0.30, 0.30, 0.18, ry=25.0, sx=1.05, sy=0.90, sz=0.72))
    b.add(rock(0.20), "rock_light", place(0.52, -0.18, 0.14, ry=50.0))
    b.add(rock(0.17), "rock_light", place(-0.30, -0.34, 0.11, ry=-15.0))
    b.add(rock(0.17), "rock", place(0.18, -0.42, 0.10, ry=70.0))
    b.add(rock(0.15), "rock", place(-0.60, -0.10, 0.10, ry=40.0))
    # 2) three angular wedge shards biting into the silhouette
    b.add(K.taper(0.22, 0.14, 0.10, 0.05, 0.00, 0.30), "rock", place(0.72, 0.10, 0.05, ry=-25.0))
    b.add(K.taper(0.16, 0.10, 0.07, 0.04, 0.00, 0.22), "rock_light", place(-0.14, 0.52, 0.05, ry=60.0))
    b.add(K.taper(0.12, 0.08, 0.05, 0.035, 0.00, 0.18), "rock", place(0.42, 0.55, 0.05, ry=10.0))
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
