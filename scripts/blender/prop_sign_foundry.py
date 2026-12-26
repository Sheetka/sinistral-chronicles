# scripts/blender/prop_sign_foundry.py - Ticket T0092 - Foundry Annex hanging anvil & hammer sign.
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K
NAME = 'prop_sign_foundry'
SLOTS = ('metal', 'iron', 'stone')
SLOT_GREY = {'metal': 0.45, 'iron': 0.30, 'stone': 0.25}
TRI_BUDGET = 120

def build():
    b = K.Builder(NAME)
    b.add(K.cube(0.12, 0.02, 0.30), 'iron', K.at(0.0, 0.0, 0.16))
    b.add(K.cube(0.16, 0.08, 0.10), 'metal', K.at(0.0, 0.02, 0.0))
    b.add(K.cube(0.08, 0.04, 0.12), 'metal', K.at(-0.06, 0.04, 0.04))
    b.add(K.cube(0.16, 0.03, 0.02), 'metal', K.at(0.0, 0.06, -0.04))
    b.add(K.cube(0.20, 0.03, 0.06), 'metal', K.at(0.0, -0.04, -0.08))
    return b

if __name__ == '__main__':
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
