# scripts/blender/prop_sign_scales.py - Ticket T0092 - Sera's Scalehouse hanging golden balance scales.
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K
NAME = 'prop_sign_scales'
SLOTS = ('metal', 'chain', 'cloth')
SLOT_GREY = {'metal': 0.60, 'chain': 0.30, 'cloth': 0.40}
TRI_BUDGET = 120

def build():
    b = K.Builder(NAME)
    b.add(K.cube(0.15, 0.02, 0.30), 'metal', K.at(0.0, 0.0, 0.16))
    b.add(K.cube(0.20, 0.03, 0.10), 'metal', K.at(0.0, 0.05, 0.0))
    b.add(K.cube(0.20, 0.03, 0.10), 'metal', K.at(0.0, -0.05, 0.0))
    b.add(K.cube(0.10, 0.08, 0.02), 'chain', K.at(-0.08, 0.0, -0.03))
    b.add(K.cube(0.10, 0.08, 0.02), 'chain', K.at(0.08, 0.0, -0.03))
    b.add(K.cube(0.015, 0.015, 0.10), 'chain', K.at(0.0, 0.04, 0.0))
    b.add(K.cube(0.015, 0.015, 0.10), 'chain', K.at(0.0, -0.04, 0.0))
    return b

if __name__ == '__main__':
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
