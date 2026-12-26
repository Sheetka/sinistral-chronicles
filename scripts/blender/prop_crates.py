"""
scripts/blender/prop_crates.py - T090 - dock / Foundry / market clutter.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_crates.py
  node scripts/convert-3d-model.js assets/models/prop_crates.glb

A clustered drop (T090): two iron-banded barrels, two rotated wooden crates
and two slumped cloth sacks - the docks, Foundry Annex and Wellmarket set
dressing.  Front = Blender -Y, origin at the ground centre, 1 tile = 1 unit.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_crates"
SLOTS = ("wood", "stone_dark", "cloth")
SLOT_GREY = {"wood": 0.42, "stone_dark": 0.30, "cloth": 0.56}
TRI_BUDGET = 300


def ball(r, subdiv=1):
    """A low-poly icosphere (20 tris at subdiv 1) - the slumped sack."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    bm.verts.index_update()
    v = [tuple(p.co) for p in bm.verts]
    f = [tuple(p.index for p in fc.verts) for fc in bm.faces]
    bm.free()
    return v, f


def barrel(b, cx, cy):
    """An 8-sided bulged barrel with one iron band at the bulge."""
    b.add(K.prism(0.12, 0.165, 0.0, 0.17, 8, cx, cy), "wood")
    b.add(K.prism(0.165, 0.115, 0.17, 0.34, 8, cx, cy), "wood")
    b.add(K.prism(0.178, 0.178, 0.155, 0.185, 8, cx, cy), "stone_dark")


def build():
    b = K.Builder(NAME)
    barrel(b, -0.30, -0.12)
    barrel(b, 0.28, 0.18)
    # two crates, rotated for a natural cluster
    b.add(K.cube(0.14, 0.14, 0.14), "wood",
          Matrix.Translation((-0.02, 0.30, 0.14))
          @ Matrix.Rotation(math.radians(18.0), 4, "Z"))
    b.add(K.cube(0.10, 0.10, 0.10), "wood",
          Matrix.Translation((0.10, 0.30, 0.10))
          @ Matrix.Rotation(math.radians(-12.0), 4, "Z"))
    # two slumped cloth sacks
    b.add(ball(0.10), "cloth", K.at(0.02, -0.35, 0.09, 1.0, 1.0, 0.75))
    b.add(ball(0.085), "cloth", K.at(0.24, -0.32, 0.075, 1.0, 1.0, 0.8))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
