"""
scripts/blender/prop_bollard.py - F0022 - Elcid canal-quay dressing.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_bollard.py
  node scripts/convert-3d-model.js assets/models/prop_bollard.glb

A quay mooring bollard (F0022): an iron-capped wooden post on a stone plinth
with a coiled rope ring at its foot - the Elcid canal-edge dressing.
Front = Blender -Y, origin at the ground centre, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_bollard"
SLOTS = ("wood", "stone", "stone_dark", "cloth")
SLOT_GREY = {"wood": 0.42, "stone": 0.52, "stone_dark": 0.30, "cloth": 0.56}
TRI_BUDGET = 220


def build():
    b = K.Builder(NAME)
    # stone plinth base (sunk slightly so it reads seated on the quay)
    b.add(K.prism(0.17, 0.15, 0.0, 0.08, 8), "stone")
    b.add(K.prism(0.15, 0.15, 0.08, 0.12, 8), "stone_dark")
    # wooden post: slight taper, 8 sides
    b.add(K.prism(0.095, 0.085, 0.12, 0.72, 8), "wood")
    # iron band near the top (the mooring collar)
    b.add(K.prism(0.105, 0.105, 0.58, 0.64, 8), "stone_dark")
    # iron cap (flared, domed)
    b.add(K.prism(0.105, 0.13, 0.72, 0.76, 8), "stone_dark")
    b.add(K.prism(0.13, 0.03, 0.76, 0.83, 8), "stone_dark")
    # coiled rope at the foot: two stacked low rings (cloth = rope tone)
    for z in (0.16, 0.20):
        b.add(K.prism(0.16, 0.13, z, z + 0.035, 8), "cloth")
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
