"""
Ticket 54 — Smith NPC body (low‑poly, 3D, idle clip).
Distinct silhouette: muscular arms, long hair trimmed back, leather gear.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import npc_kit as K

NAME = "npc_smith"
SLOTS = ("skin", "hair", "outfit", "trim")
TRI_BUDGET = 800

def build():
    b = K.Builder(NAME)
    # heavy torso
    b.add(K.box(-0.11, 0.11, -0.05, 0.10, -0.30, 0.16), "skin", "root", K.at(0.0, 0.0, 0.0))
    # leather apron
    b.add(K.taper(0.15, 0.0, 0.40, 0.86, (0.075, 0.065), (0.095, 0.070)), "outfit", "root", K.at(0.0, 0.0, 0.58))
    # back/trim strap
    b.add(K.taper(0.02, 0.0, 0.78, 1.02, (0.095, 0.025), (0.095, 0.020)), "trim", "root", K.at(0.0, 0.0, 0.74))
    # head (long hair)
    b.add(K.ball(0.12, 1), "skin", "root", K.at(0.0, 0.0, 1.12))
    b.add(K.taper(0.0, 0.0, 1.02, 1.28, (0.120, 0.115), (0.115, 0.110)), "hair", "root", K.at(0.0, 0.0, 1.02))
    return b

if __name__ == "__main__":
    K.finish(build(), NAME, SLOTS, TRI_BUDGET)