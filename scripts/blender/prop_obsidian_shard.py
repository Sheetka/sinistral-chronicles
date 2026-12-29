"""
scripts/blender/prop_obsidian_shard.py - T0166 - Sinistral Peak obsidian shard.

An angular dark crystal/mineral cluster.
Origin at the ground centre, 1 tile = 1 unit.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

NAME = "prop_obsidian_shard"
SLOTS = ("stone_dark",)
SLOT_GREY = {"stone_dark": 0.30}
TRI_BUDGET = 220


def build():
    b = K.Builder(NAME)
    # central tall shard
    b.add(K.prism(0.12, 0.0, 0.0, 0.75, 5), "stone_dark", K.at(0.0, 0.0, 0.0))
    # smaller leaning shards around it
    b.add(K.prism(0.09, 0.0, 0.0, 0.48, 5), "stone_dark", K.at(0.18, 0.06, 0.0))
    b.add(K.prism(0.08, 0.0, 0.0, 0.40, 5), "stone_dark", K.at(-0.16, -0.05, 0.0))
    b.add(K.prism(0.07, 0.0, 0.0, 0.32, 5), "stone_dark", K.at(0.02, 0.20, 0.0))
    return b


if __name__ == "__main__":
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
