"""
Ticket 54 — Paracels NPC body (low‑poly, 3D, idle clip).
Distinct silhouette: alchemist hood + scarf.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import npc_kit as K

NAME = "npc_paracels"
SLOTS = ("skin", "hair", "outfit", "trim")
TRI_BUDGET = 740

def build():
    b = K.Builder(NAME)
    # torso
    b.add(K.box(-0.09, 0.09, -0.04, 0.10, -0.32, 0.16), "skin", "root", K.at(0.0, 0.0, 0.0))
    # robe front
    b.add(K.taper(0.12, 0.0, 0.44, 0.88, (0.050, 0.045), (0.070, 0.055)), "outfit", "root", K.at(0.0, 0.0, 0.60))
    # hood over head
    b.add(K.taper(0.0, 0.0, 1.08, 1.36, (0.095, 0.085), (0.105, 0.090)), "outfit", "root", K.at(0.0, 0.0, 1.04))
    # scarf
    b.add(K.taper(0.03, 0.0, 1.00, 1.24, (0.070, 0.030), (0.075, 0.025)), "trim", "root", K.at(0.0, 0.0, 1.00))
    b.add(K.ball(0.10, 1), "skin", "root", K.at(0.0, 0.0, 1.32))
    return b

if __name__ == "__main__":
    K.finish(build(), NAME, SLOTS, TRI_BUDGET)