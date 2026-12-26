# scripts/blender/prop_banner.py - Ticket T0092 - purple & gold Covenant wall banner.
import os
import sys
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K
NAME = 'prop_banner'
SLOTS = ('metal', 'cloth')
SLOT_GREY = {'metal': 0.40, 'cloth': 0.55}
TRI_BUDGET = 60

def build():
    b = K.Builder(NAME)
    b.add(K.cube(0.08, 0.08, 1.00), 'metal', K.at(0.04, 0.04, 0.5))
    b.add(K.cube(0.40, 0.03, 0.04), 'metal', K.at(0.20, 0.94, 0.98))
    b.add(K.cube(0.40, 0.03, 0.04), 'metal', K.at(0.20, 0.94, 0.02))
    b.add(K.cube(0.38, 0.02, 0.90), 'cloth', K.at(0.21, 0.95, 0.5))
    return b

if __name__ == '__main__':
    K.finish(NAME, build(), SLOTS, SLOT_GREY, TRI_BUDGET)
