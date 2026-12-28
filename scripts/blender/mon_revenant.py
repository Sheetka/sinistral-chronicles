r"""
scripts/blender/mon_revenant.py - T0137 stretch - mon_revenant v2: the
Unclaimed Frame (skeletal_revenant, D215 shape: soldier).

  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" ^
      --background --python scripts/blender/mon_revenant.py

  node scripts/convert-3d-model.js assets/models/mon_revenant.glb

The gaunt upright bone-frame (bible 14.12 soldier row + the D275 Unclaimed
Frame style sheet): thin bone legs + pelvis over a ragged dark loincloth,
a bone spine column with three rib bars + sternum and a dark hollow core,
a clavicle bar, a gaunt skull with dark sockets, thin bone arms, a spiked
dark shoulder plate (three bone spikes) on the right shoulder and a dark
9-gon saw-blade disc with 8 rim teeth bolted to the left hand.  Rigid
weights on the shared 17-bone MonsterRig; slots bone + dark; clips idle .
walk . attack . cast . hit; <= 2000 tris; bevel width=0 (organic char-pair
v2 precedent).  Dev 1 re-enables the species->model mapping in
monsterPlaceholders.js on merge (T43 revert).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import mon_kit as M

NAME = "mon_revenant"
REQUIRED = ("bone", "dark")


def build():
    b = M.Builder(NAME)
    # ---- thin bone legs + feet ----
    for side, s in (("l", 1.0), ("r", -1.0)):
        lx = s * 0.105
        b.add(M.loft([
            (0.380, 0.055, 0.060, lx, 0.000),
            (0.560, 0.070, 0.075, lx, 0.000),
            (0.720, 0.075, 0.080, lx, 0.000),
        ], sides=8), "bone", "thigh_" + side)
        b.add(M.loft([
            (0.080, 0.050, 0.055, lx, -0.010),
            (0.240, 0.062, 0.068, lx, 0.000),
            (0.380, 0.066, 0.070, lx, 0.000),
        ], sides=8), "bone", "shin_" + side)
        b.add(M.box(-0.075, 0.075, -0.160, 0.015, 0.000, 0.070), "bone", "foot_" + side,
              M.place(lx, 0.0, 0.0))
    # ---- pelvis + ragged loincloth (dark) ----
    b.add(M.loft([
        (0.700, 0.140, 0.110, 0.0, 0.000),
        (0.800, 0.130, 0.100, 0.0, 0.000),
        (0.880, 0.110, 0.090, 0.0, 0.000),
    ], sides=10), "bone", "hip")
    b.add(M.taper(0.0, -0.120, 0.600, 0.700, (0.160, 0.090), (0.140, 0.050)), "dark", "hip")
    b.add(M.taper(0.0, 0.100, 0.580, 0.700, (0.120, 0.070), (0.100, 0.040)), "dark", "hip")
    # ---- spine column + rib cage (bone) + hollow core (dark) ----
    b.add(M.loft([
        (0.860, 0.100, 0.085, 0.0, 0.050),
        (1.000, 0.105, 0.090, 0.0, 0.040),
        (1.140, 0.100, 0.085, 0.0, 0.020),
    ], sides=8), "bone", "spine")
    for (w, rz0, rz1) in ((0.20, 0.900, 0.955), (0.21, 1.000, 1.055), (0.19, 1.100, 1.150)):
        b.add(M.box(-w, w, -0.155, -0.120, rz0, rz1), "bone", "spine")
    b.add(M.box(-0.035, 0.035, -0.200, -0.130, 0.950, 1.140), "bone", "chest")
    b.add(M.ball(0.085, 1), "dark", "chest", M.place(0.0, -0.020, 1.030, sx=1.0, sy=0.7, sz=1.3))
    b.add(M.box(-0.220, 0.220, -0.140, -0.110, 1.170, 1.210), "bone", "chest")
    # ---- gaunt skull (head) ----
    b.add(M.loft([
        (1.200, 0.105, 0.095, 0.0, 0.000),
        (1.300, 0.130, 0.120, 0.0, -0.010),
        (1.400, 0.120, 0.105, 0.0, 0.000),
        (1.460, 0.060, 0.050, 0.0, 0.010),
    ], sides=8), "bone", "head")
    b.add(M.box(-0.075, 0.075, -0.160, -0.115, 1.190, 1.250), "dark", "head")
    for s in (1.0, -1.0):
        b.add(M.ball(0.030, 1), "dark", "head", M.place(s * 0.055, -0.115, 1.335))
    # ---- thin bone arms (both sides) ----
    for side, s in (("l", 1.0), ("r", -1.0)):
        ax = s * 0.245
        fx = s * 0.290
        b.add(M.loft([
            (0.980, 0.055, 0.060, ax, 0.000),
            (1.060, 0.065, 0.070, ax, 0.000),
        ], sides=8), "bone", "upperarm_" + side)
        b.add(M.loft([
            (0.700, 0.048, 0.052, fx, -0.010),
            (0.900, 0.055, 0.058, fx, 0.000),
            (0.990, 0.058, 0.060, ax, 0.000),
        ], sides=8), "bone", "lowerarm_" + side)
        b.add(M.ball(0.055, 1), "bone", "hand_" + side, M.place(fx, -0.020, 0.660))
    # ---- spiked dark shoulder plate on the right shoulder ----
    b.add(M.taper(-0.245, 0.020, 1.140, 1.300, (0.110, 0.090), (0.140, 0.100)), "dark", "upperarm_r")
    for (dx, h) in ((-0.080, 0.160), (0.000, 0.200), (0.080, 0.140)):
        b.add(M.prism(0.026, 0.004, 0.0, h, 4), "bone", "upperarm_r",
              M.place(-0.245 + dx, 0.000, 1.300, rx=-22.0, rz=-dx * 90.0))
    # ---- the saw-blade disc on the left hand (dark, 8 rim teeth) ----
    b.add(M.prism(0.150, 0.008, 0.000, 0.030, 9), "dark", "hand_l",
          M.place(0.300, -0.100, 0.660, rx=90.0))
    for k in range(8):
        th = 45.0 * k
        rad = math.radians(th)
        b.add(M.prism(0.020, 0.003, 0.0, 0.070, 4), "dark", "hand_l",
              M.place(0.300 + 0.155 * math.sin(rad), -0.100, 0.660 + 0.155 * math.cos(rad), ry=th))
    return b


if __name__ == "__main__":
    M.finish(NAME, build(), REQUIRED, width=0.0)
