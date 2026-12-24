"""
Ticket 54 — Selina NPC body (low‑poly, 3D, idle clip).
Distinct silhouette: tall, slim, dressed for market/weather.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import npc_kit as K

NAME = "npc_selina"
SLOTS = ("skin", "hair", "outfit", "trim")
TRI_BUDGET = 720

def build():
    b = K.Builder(NAME)
    # torso (taller than villager)
    b.add(K.box(-0.09, 0.09, -0.04, 0.10, -0.33, 0.16), "skin", "root", K.at(0.0, 0.0, 0.0))
    # coat flare
    b.add(K.taper(0.13, 0.0, 0.42, 0.86, (0.055, 0.050), (0.075, 0.055)), "outfit", "root", K.at(0.0, 0.0, 0.58))
    # head
    b.add(K.ball(0.105, 1), "skin", "root", K.at(0.0, 0.0, 1.12))
    # hair / trim on head
    b.add(K.taper(0.0, 0.0, 1.06, 1.30, (0.105, 0.105), (0.105, 0.100)), "hair", "root", K.at(0.0, 0.0, 1.06))
    return b

if __name__ == "__main__":
    K.finish(build(), NAME, SLOTS, TRI_BUDGET)