"""
Ticket 54 — Villager NPC body (low‑poly, 3D, idle clip).
"""

import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import npc_kit as K

NAME = "npc_villager"
SLOTS = ("skin", "hair", "outfit", "trim")
TRI_BUDGET = 800

def build():
    b = K.Builder(NAME)
    # simple torso + limbs using shared conventions
    b.add(K.box(0.30, 0.20, -0.05, 0.10, -0.30, 0.15), "skin", "root", K.at(0.0, 0.0, 0.0))
    b.add(K.taper(0.10, 0.0, 0.40, 0.80, (0.04, 0.04), (0.05, 0.05)), "outfit", "root", K.at(0.0, 0.0, 0.60))
    b.add(K.ball(0.12, 1), "skin", "root", K.at(0.0, 0.0, 1.10))
    return b

if __name__ == "__main__":
    K.finish(build(), NAME, SLOTS, TRI_BUDGET)