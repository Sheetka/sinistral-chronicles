"""
scripts/blender/bld_watchtower.py - Ticket 31b - the Overworld Watchtower (bld_watchtower).

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/bld_watchtower.py

  node scripts/convert-3d-model.js assets/models/bld_watchtower.glb

A tapered 2 u x 1 u gothic stone lookout tower (2.4 u+): octagonal shaft on a
stone plinth, machicolation lip, pitched slate cap, a recessed doorway and twin
warm doorway sconces beside the Phenomenon Gate (front = Blender -Y).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "bld_watchtower"
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "hollow")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "hollow": 0.16}
TRI_BUDGET = 550


def build():
    b = K.Builder(NAME)
    # stone plinth (2 wide x 1 deep footprint)
    b.add(K.cube(0.98, 0.52, 0.1), "stone_dark", K.at(0.0, 0.0, 0.1))
    # tapered octagonal shaft, squashed to the 2 x 1 footprint
    sx = K.at(0.0, 0.0, 0.0, 1.0, 0.84, 1.0)
    b.add(K.prism(0.62, 0.5, 0.2, 2.8, 8), "stone", sx)
    # machicolation lip + pitched slate cap
    b.add(K.prism(0.7, 0.7, 2.8, 2.98, 8), "stone_dark", sx)
    b.add(K.prism(0.76, 0.0, 2.98, 4.05, 8), "roof_slate", sx)
    # crenel blocks around the lip
    for i in range(4):
        a = math.pi * 0.25 + i * math.pi * 0.5
        b.add(K.cube(0.13, 0.1, 0.14), "stone_dark",
              K.at(0.58 * math.cos(a), 0.48 * math.sin(a), 3.08))
    # recessed doorway on the front (Blender -Y): stone frame + wood door + lintel
    b.add(K.cube(0.34, 0.07, 0.55), "stone_dark", K.at(0.0, -0.5, 0.62))
    b.add(K.cube(0.22, 0.05, 0.46), "wood", K.at(0.0, -0.54, 0.56))
    b.add(K.cube(0.44, 0.09, 0.08), "stone_dark", K.at(0.0, -0.51, 1.22))
    # twin warm doorway sconces + arrow slits
    for wx in (-0.3, 0.3):
        b.add(K.cube(0.09, 0.09, 0.15), "ember", K.at(wx, -0.52, 1.02))
        b.add(K.cube(0.05, 0.04, 0.34), "hollow", K.at(wx * 1.6, -0.5, 1.9))
    b.add(K.cube(0.04, 0.05, 0.34), "hollow", K.at(0.6, 0.0, 1.9))
    # small iron roof finial
    b.add(K.cube(0.03, 0.03, 0.22), "metal", K.at(0.0, 0.0, 4.15))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
