# scripts/blender/prop_sign_apothecary.py - Ticket T0092 - Apothecary hanging mortar/herb sign.
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K
NAME = 'prop_sign_apothecary'
SLOTS = ('metal', 'stone', 'cloth')
SLOT_GREY = {'metal': 0.50, 'stone': 0.30, 'cloth': 0.40}
TRI_BUDGET = 100

def build():
    b = K.Builder(NAME)
    b.add(K.cube(0.14, 0.05, 0.15), 'stone', K.at(0.5, 0.25, 0.1))
    b.add(K.cube(0.08, 0.06, 0.12), 'metal', K.at(0.5, 0.35, 0.1))
    b.add(K.cube(0.10, 0.04, 0.08), 'stone', K.at(0.5, 0.65, 0.1))
    return b

if __name__ == '__main__':
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
