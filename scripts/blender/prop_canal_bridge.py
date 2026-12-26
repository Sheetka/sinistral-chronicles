"""
scripts/blender/prop_canal_bridge.py - T0090 - the arched canal bridge.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_canal_bridge.py
  node scripts/convert-3d-model.js assets/models/prop_canal_bridge.glb

A raised stone arch over a 1-tile canal (T090): the walk axis runs along
Blender Y (deck 1.56 u long), the arch opening spans 0.84 u between the
abutment faces with a 0.80 u interior crown - well over the 0.55 u clearance
the prop_riverboat needs (her lantern tops at 0.58 u).  Stone abutments, a
six-segment arch ring, keystone, deck slab, stone parapets and timber kerbs.
Origin at the canal-bank base plane, front = Blender -Y, 1 tile = 1 unit.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_canal_bridge"
SLOTS = ("stone", "stone_dark", "wood")
SLOT_GREY = {"stone": 0.52, "stone_dark": 0.30, "wood": 0.40}
TRI_BUDGET = 240


def build():
    b = K.Builder(NAME)
    # abutment piers at both banks (the walk ends)
    b.add(K.cube(0.5, 0.18, 0.31), "stone", K.at(0.0, 0.60, 0.31))
    b.add(K.cube(0.5, 0.18, 0.31), "stone", K.at(0.0, -0.60, 0.31))
    # six-segment arch ring: radius mid 0.485, centre z 0.38, opening 0.80 u
    for deg in (15, 45, 75, 105, 135, 165):
        a = math.radians(deg)
        m = (Matrix.Translation((0.0, 0.485 * math.cos(a), 0.38 + 0.485 * math.sin(a)))
             @ Matrix.Rotation(a, 4, "X"))
        b.add(K.cube(0.5, 0.065, 0.125), "stone", m)
    # keystone plugging the ring to the deck soffit
    b.add(K.cube(0.12, 0.10, 0.05), "stone", K.at(0.0, 0.0, 0.845))
    # the deck slab (walk surface 0.97 u)
    b.add(K.cube(0.5, 0.78, 0.045), "stone", K.at(0.0, 0.0, 0.925))
    # stone parapets with caps
    for sx in (0.435, -0.435):
        b.add(K.cube(0.065, 0.78, 0.08), "stone_dark", K.at(sx, 0.0, 1.05))
        b.add(K.cube(0.085, 0.78, 0.015), "stone", K.at(sx, 0.0, 1.145))
    # timber kerb strips inside the parapets
    b.add(K.cube(0.03, 0.78, 0.015), "wood", K.at(0.32, 0.0, 0.985))
    b.add(K.cube(0.03, 0.78, 0.015), "wood", K.at(-0.32, 0.0, 0.985))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
