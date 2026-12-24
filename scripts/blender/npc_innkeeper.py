"""
Ticket 54 — Innkeeper NPC body (low‑poly, 3D, idle clip).
Distinct silhouette: stockier build, apron.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import npc_kit as K

NAME = "npc_innkeeper"
SLOTS = ("skin", "hair", "outfit", "trim")
TRI_BUDGET = 760

def build():
    b = K.Builder(NAME)
    # broader torso
    b.add(K.box(-0.12, 0.12, -0.05, 0.10, -0.28, 0.17), "skin", "root", K.at(0.0, 0.0, 0.0))
    # apron over torso
    b.add(K.taper(0.14, 0.0, 0.38, 0.82, (0.070, 0.060), (0.085, 0.065)), "outfit", "root", K.at(0.0, 0.0, 0.55))
    b.add(K.taper(0.04, 0.0, 0.72, 0.95, (0.085, 0.045), (0.085, 0.040)), "trim", "root", K.at(0.0, 0.0, 0.68))
    # head
    b.add(K.ball(0.115, 1), "skin", "root", K.at(0.0, 0.0, 1.12))
    return b

if __name__ == "__main__":
    K.finish(build(), NAME, SLOTS, TRI_BUDGET)