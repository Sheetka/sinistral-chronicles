# scripts/blender/prop_sign_inn.py - Ticket T0092 - Walled Lamp Inn hanging lantern tavern sign.
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K
NAME = 'prop_sign_inn'
SLOTS = ('metal', 'wood', 'cloth')
SLOT_GREY = {'metal': 0.55, 'wood': 0.45, 'cloth': 0.50}
TRI_BUDGET = 100

def build():
    b = K.Builder(NAME)
    b.add(K.cube(0.12, 0.05, 0.15), 'metal', K.at(0.5, 0.25, 0.1))
    b.add(K.cube(0.18, 0.04, 0.08), 'metal', K.at(0.5, 0.35, 0.1))
    b.add(K.cube(0.18, 0.04, 0.08), 'metal', K.at(0.5, 0.65, 0.1))
    b.add(K.cube(0.10, 0.06, 0.12), 'metal', K.at(0.5, 0.85, 0.1))
    return b

if __name__ == '__main__':
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
