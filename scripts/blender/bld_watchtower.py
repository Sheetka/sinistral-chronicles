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
SLOTS = ("stone", "stone_dark", "wood", "ember", "roof_slate", "metal", "hollow", "moss")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42,
             "ember": 0.86, "roof_slate": 0.36, "metal": 0.60, "hollow": 0.16,
             "moss": 0.36}
TRI_BUDGET = 2000


def build():
    b = K.Builder(NAME)
    # 0) battered plinth (T0134) on the 2 wide x 1 deep footprint
    b.add(K.taper(1.02, 0.56, 0.98, 0.52, 0.00, 0.12), "stone_dark", K.at(0.0, 0.0, 0.0))
    sx = K.at(0.0, 0.0, 0.0, 1.0, 0.84, 1.0)
    # 1) battered octagonal shaft, squashed to the 2 x 1 footprint
    b.add(K.prism(0.66, 0.50, 0.12, 2.80, 8), "stone", sx)
    # 2) string bands up the shaft
    b.add(K.prism(0.56, 0.56, 1.20, 1.32, 8), "stone_dark", sx)
    b.add(K.prism(0.56, 0.56, 2.10, 2.22, 8), "stone_dark", sx)
    # 3) corbelled crown flare + machicolation lip
    b.add(K.prism(0.50, 0.62, 2.80, 3.00, 8), "stone_dark", sx)
    b.add(K.prism(0.64, 0.64, 3.00, 3.10, 8), "stone_dark", sx)
    # 4) sloped-cap merlons around the crown
    for i in range(8):
        a = math.pi * 0.125 + i * math.pi * 0.25
        K.merlon(b, 0.58 * math.cos(a), 0.48 * math.sin(a), 3.10, 0.11, 0.09, h=0.13)
    # 5) pitched slate cap + small iron finial
    b.add(K.prism(0.76, 0.0, 3.16, 4.15, 8), "roof_slate", sx)
    b.add(K.cube(0.03, 0.03, 0.22), "metal", K.at(0.0, 0.0, 4.26))
    # 6) recessed doorway on the front: voussoir arch + wood door + step
    b.add(K.cube(0.42, 0.08, 0.62), "stone_dark", K.at(0.0, -0.50, 0.62))
    K.arch(b, 0.0, -0.57, 0.60, 0.28, hw=0.07, wy=0.05)
    b.add(K.cube(0.22, 0.05, 0.46), "wood", K.at(0.0, -0.56, 0.52))
    b.add(K.taper(0.36, 0.10, 0.32, 0.08, 0.0, 0.06), "stone_dark", K.at(0.0, -0.53, 0.0))
    # 7) twin warm doorway sconces + framed arrow slits
    for wx in (-0.3, 0.3):
        b.add(K.cube(0.09, 0.09, 0.15), "ember", K.at(wx, -0.52, 1.02))
        b.add(K.cube(0.08, 0.05, 0.40), "stone_dark", K.at(wx * 1.6, -0.50, 1.98))
        b.add(K.cube(0.05, 0.04, 0.32), "hollow", K.at(wx * 1.6, -0.51, 1.98))
    b.add(K.cube(0.05, 0.08, 0.40), "stone_dark", K.at(0.6, 0.0, 1.98))
    b.add(K.cube(0.04, 0.05, 0.32), "hollow", K.at(0.62, 0.0, 1.98))
    # 8) moss at the base
    K.moss_tuft(b, -0.8, -0.5, 0.16, 0.14, 0.05, 0.13)
    K.moss_tuft(b, 0.7, 0.4, 0.14, 0.05, 0.22, 0.11)
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
