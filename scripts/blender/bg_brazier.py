"""
scripts/blender/bg_brazier.py - battlefield midground silhouettes, pass 2:
the ruined shrine brazier (bg_brazier) for the battle cyclorama.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bg_brazier.py

  node scripts/convert-3d-model.js assets/models/bg_brazier.glb

A gothic pedestal brazier for the shrine / elcid cyclorama layer (bible
14.5 / 14.10): ONE flat-shaded mesh, origin at the ground contact, +Z up
(glTF turns it +Y), 1 tile = 1 unit, ~1.0 u wide x ~1.45 u tall. Stepped
plinth, 6-gon shaft, capital, a flared bowl carrying an ember bed, two
snapped flanking posts and three loose ember shards. Tint slots:
stone + stone_dark + ember (the game warms the ember slot per theme).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

from mathutils import Matrix

NAME = "bg_brazier"
SLOTS = ("stone", "stone_dark", "ember")
SLOT_GREY = {"stone": 0.40, "stone_dark": 0.26, "ember": 0.62}
TRI_BUDGET = 300
TRI_FLOOR = 150


def shard(b, x, y, z, r, h, sides=5):
    """A small loose ember shard - an upward 5-gon cone."""
    b.add(K.prism(r, 0.0, 0.0, h, sides), "ember", K.at(x, y, z))


def build():
    b = K.Builder(NAME)
    # 0) stepped plinth
    b.add(K.cube(0.30, 0.30, 0.06), "stone_dark", K.at(0.0, 0.0, 0.06))
    b.add(K.taper(0.26, 0.26, 0.20, 0.20, 0.12, 0.34), "stone", K.at(0.0, 0.0, 0.0))
    # 1) 6-gon shaft
    b.add(K.prism(0.14, 0.10, 0.34, 0.86, 6), "stone", K.at(0.0, 0.0, 0.0))
    # 2) capital + a slim collar band
    b.add(K.cube(0.17, 0.17, 0.045), "stone_dark", K.at(0.0, 0.0, 0.905))
    b.add(K.cube(0.06, 0.06, 0.03), "stone_dark", K.at(0.0, 0.0, 0.975))
    # 3) the flared bowl
    b.add(K.prism(0.11, 0.26, 0.98, 1.12, 6), "stone_dark", K.at(0.0, 0.0, 0.0))
    # 4) the ember bed
    b.add(K.prism(0.20, 0.0, 1.12, 1.38, 6), "ember", K.at(0.0, 0.0, 0.0))
    # 5) two snapped flanking posts
    b.add(K.prism(0.050, 0.035, 0.0, 0.58, 5), "stone", K.at(-0.42, 0.10, 0.04))
    b.add(K.prism(0.050, 0.032, 0.0, 0.40, 5), "stone", K.at(0.44, 0.08, 0.04))
    # 6) three loose ember shards around the base
    shard(b, -0.34, -0.22, 0.02, 0.055, 0.14)
    shard(b, 0.30, -0.26, 0.02, 0.048, 0.12)
    shard(b, 0.08, 0.36, 0.02, 0.042, 0.10)
    return b


if __name__ == "__main__":
    tris = K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
    assert tris >= TRI_FLOOR, "%d tris under the %d floor" % (tris, TRI_FLOOR)
