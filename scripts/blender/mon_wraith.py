r"""
scripts/blender/mon_wraith.py - T0137 - mon_wraith v2: the Torn Cherub
(blightwing_wraith, D215 shape: wraith).

  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" ^
      --background --python scripts/blender/mon_wraith.py

  node scripts/convert-3d-model.js assets/models/mon_wraith.glb

A floating spectral torso (bible 14.12 wraith row): a ghost robe that thins
to a tail taper (no legs), a spectral waist + chest, two ragged wing planes
per side (a dark membrane blade + a spectre leading-edge spar + three hanging
tatters), dark shroud rags, a drooping dark hood over a pale spectre mask with
dark eye sockets, chest hollow + core glow, shoulder crown spikes.  Rigid
weights on the shared 17-bone MonsterRig; slots spectre + dark; clips idle .
walk . attack . cast . hit; <= 2000 tris.  Top ~1.66 u, wings +-0.84 u.
"""

import math

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import mon_kit as M

NAME = "mon_wraith"
REQUIRED = ("spectre", "dark")


def build():
    b = M.Builder(NAME)
    # ---- tail taper (root): the robe thins to a wisp above the ground ----
    b.add(M.loft([
        (0.030, 0.035, 0.030, 0.0, 0.100),
        (0.240, 0.100, 0.080, 0.0, 0.060),
        (0.480, 0.160, 0.120, 0.0, 0.030),
        (0.700, 0.200, 0.150, 0.0, 0.000),
    ], sides=12), "spectre", "root")
    # ---- robed lower body (hip) ----
    b.add(M.loft([
        (0.660, 0.205, 0.155, 0.0, 0.000),
        (0.860, 0.230, 0.170, 0.0, -0.010),
        (1.020, 0.250, 0.185, 0.0, -0.010),
    ], sides=12), "spectre", "hip")
    # ---- torso (spine) ----
    b.add(M.loft([
        (0.990, 0.250, 0.185, 0.0, -0.010),
        (1.140, 0.280, 0.200, 0.0, -0.020),
        (1.260, 0.265, 0.190, 0.0, -0.020),
    ], sides=12), "spectre", "spine")
    # ---- chest + shoulders (chest) ----
    b.add(M.loft([
        (1.230, 0.265, 0.190, 0.0, -0.020),
        (1.330, 0.300, 0.195, 0.0, -0.020),
        (1.400, 0.200, 0.150, 0.0, -0.020),
    ], sides=12), "spectre", "chest")
    # ---- ragged shroud tatters off the waist (dark) ----
    rags = (
        (-0.240, -0.100, 0.920, 0.340, 150.0, 18.0),
        (0.260, -0.060, 0.980, 0.300, 156.0, -20.0),
        (-0.200, 0.140, 0.860, 0.380, 204.0, 12.0),
        (0.180, 0.160, 0.820, 0.360, 200.0, -14.0),
        (0.000, -0.200, 0.800, 0.320, 162.0, -2.0),
        (0.050, 0.220, 0.900, 0.400, 206.0, 4.0),
    )
    for (qx, qy, qz, ql, qrx, qry) in rags:
        b.add(M.taper(0.0, 0.0, 0.0, ql, (0.045, 0.030), (0.008, 0.008)),
              "dark", "hip", M.place(qx, qy, qz, rx=qrx, ry=qry))
    # ---- wings (upperarm_l / upperarm_r): ragged membrane + spar + tatters --
    for side, s in (("l", 1.0), ("r", -1.0)):
        b.add(M.loft([
            (0.000, 0.030, 0.020, 0.0, 0.0),
            (0.160, 0.140, 0.028, 0.0, 0.0),
            (0.380, 0.175, 0.022, 0.0, 0.0),
            (0.600, 0.090, 0.012, 0.0, 0.0),
            (0.680, 0.020, 0.008, 0.0, 0.0),
        ], sides=10), "dark", "upperarm_" + side,
              M.place(s * 0.24, 0.05, 1.20, ry=s * 62.0, rx=-8.0))
        b.add(M.taper(0.0, 0.0, 0.0, 0.560, (0.035, 0.028), (0.012, 0.012)),
              "spectre", "upperarm_" + side,
              M.place(s * 0.24, 0.03, 1.22, ry=s * 64.0, rx=-6.0))
        for k in range(3):
            fx = s * (0.400 + 0.140 * k)
            fz = 1.420 - 0.120 * k
            b.add(M.taper(0.0, 0.0, 0.0, 0.240 - 0.030 * k, (0.035, 0.014), (0.006, 0.006)),
                  "dark", "upperarm_" + side,
                  M.place(fx, 0.07 + 0.02 * k, fz, rx=170.0, ry=-s * (26.0 + 8.0 * k)))
    # ---- shoulder crown spikes (spectre) ----
    for s in (1.0, -1.0):
        b.add(M.prism(0.040, 0.006, 0.0, 0.260, 5), "spectre", "chest",
              M.place(s * 0.200, 0.060, 1.360, rx=-14.0, ry=-s * 26.0))
    # ---- chest hollow (dark) + core glow (spectre) ----
    b.add(M.ball(0.085, 1), "dark", "chest", M.place(0.0, -0.175, 1.160, sx=1.0, sy=0.7, sz=1.2))
    b.add(M.ball(0.038, 1), "spectre", "chest", M.place(0.0, -0.215, 1.160))
    # ---- drooping hood over a pale mask (head) ----
    b.add(M.loft([
        (1.300, 0.190, 0.165, 0.0, 0.010),
        (1.420, 0.235, 0.205, 0.0, 0.020),
        (1.520, 0.225, 0.195, 0.0, 0.030),
        (1.600, 0.150, 0.130, 0.0, 0.050),
        (1.650, 0.050, 0.040, 0.0, 0.090),
    ], sides=14), "dark", "head")
    b.add(M.loft([
        (1.330, 0.130, 0.110, 0.0, -0.090),
        (1.440, 0.150, 0.120, 0.0, -0.130),
        (1.530, 0.120, 0.095, 0.0, -0.130),
    ], sides=12), "spectre", "head")
    b.add(M.ball(0.030, 1), "dark", "head", M.place(0.065, -0.235, 1.455))
    b.add(M.ball(0.030, 1), "dark", "head", M.place(-0.065, -0.235, 1.455))
    return b


if __name__ == "__main__":
    M.finish(NAME, build(), REQUIRED)
