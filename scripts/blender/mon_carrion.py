r"""
scripts/blender/mon_carrion.py - T0137 - mon_carrion v2: the Severed Husk
(blighted_carrion, D215 shape: ooze).

  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" ^
      --background --python scripts/blender/mon_carrion.py

  node scripts/convert-3d-model.js assets/models/mon_carrion.glb

A low sagging blight heap (bible 14.12 ooze row): stacked blight lofts sunk
into a puddle skirt, frozen spill blobs, an exposed bone rib-cage across the
hump, jagged bone shards poking out of the back, a hunched bone skull with a
dark maw, four teeth and two pale spectre eyes.  Rigid weights on the shared
17-bone MonsterRig; slots blight + bone + dark + spectre; clips idle . walk .
attack . cast . hit; <= 2000 tris.  Top ~1.45 u (SIZE.monster 1.4 class).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import mon_kit as M

NAME = "mon_carrion"
REQUIRED = ("blight", "bone", "dark", "spectre")


def build():
    b = M.Builder(NAME)
    # ---- the blight puddle skirt (root): the heap spreads on the ground ----
    b.add(M.loft([
        (0.000, 0.545, 0.500, 0.0, 0.020),
        (0.090, 0.570, 0.520, 0.0, 0.020),
        (0.200, 0.470, 0.430, 0.0, 0.000),
    ], sides=14), "blight", "root")
    # frozen spill blobs at the rim
    b.add(M.ball(0.200, 1), "blight", "root", M.place(0.370, -0.080, 0.100, sx=1.15, sy=1.00, sz=0.55))
    b.add(M.ball(0.160, 1), "blight", "root", M.place(-0.350, 0.160, 0.080, sx=1.00, sy=1.15, sz=0.55))
    # ---- lower mound (hip) ----
    b.add(M.loft([
        (0.170, 0.410, 0.360, 0.0, -0.020),
        (0.440, 0.430, 0.380, 0.0, -0.030),
        (0.690, 0.350, 0.300, 0.0, -0.040),
    ], sides=14), "blight", "hip")
    # ---- mid hump (spine) + blisters ----
    b.add(M.loft([
        (0.630, 0.360, 0.300, 0.0, -0.040),
        (0.870, 0.340, 0.280, 0.0, -0.050),
        (1.050, 0.270, 0.220, 0.0, -0.070),
    ], sides=14), "blight", "spine")
    b.add(M.ball(0.120, 1), "blight", "spine", M.place(0.270, 0.020, 0.750, sz=0.80))
    b.add(M.ball(0.100, 1), "blight", "spine", M.place(-0.280, 0.100, 0.680, sz=0.80))
    b.add(M.ball(0.090, 1), "blight", "spine", M.place(0.100, 0.220, 0.900, sz=0.80))
    # ---- exposed bone rib-cage across the front ----
    b.add(M.box(-0.210, 0.210, -0.345, -0.300, 0.800, 0.850), "bone", "spine")
    b.add(M.box(-0.190, 0.190, -0.335, -0.290, 0.910, 0.960), "bone", "spine")
    b.add(M.box(-0.170, 0.170, -0.325, -0.280, 1.010, 1.060), "bone", "chest")
    # ---- jagged bone shards poking out of the back (the Severed Husk)
    b.add(M.prism(0.060, 0.008, 0.0, 0.400, 5), "bone", "spine",
          M.place(-0.120, 0.240, 0.900, rx=-25.0, rz=8.0))
    b.add(M.prism(0.050, 0.006, 0.0, 0.300, 5), "bone", "spine",
          M.place(0.160, 0.220, 0.860, rx=-32.0, rz=-10.0))
    b.add(M.prism(0.075, 0.010, 0.0, 0.420, 5), "bone", "chest",
          M.place(0.260, 0.060, 1.060, rx=-20.0, rz=-22.0))
    # ---- upper hump (chest) ----
    b.add(M.loft([
        (0.990, 0.290, 0.240, 0.0, -0.060),
        (1.160, 0.270, 0.220, 0.0, -0.080),
        (1.270, 0.210, 0.170, 0.0, -0.100),
    ], sides=14), "blight", "chest")
    # ---- hunched skull (head) ----
    b.add(M.loft([
        (1.210, 0.200, 0.180, 0.0, -0.140),
        (1.330, 0.190, 0.170, 0.0, -0.170),
        (1.410, 0.130, 0.120, 0.0, -0.190),
        (1.455, 0.050, 0.050, 0.0, -0.200),
    ], sides=12), "bone", "head")
    # lower jaw (bone) thrust forward under the maw
    b.add(M.taper(0.0, -0.275, 1.100, 1.180, (0.115, 0.085), (0.125, 0.075),
                  dy0=-0.020, dy1=0.000), "bone", "head")
    # maw cavity (dark)
    b.add(M.box(-0.100, 0.100, -0.345, -0.215, 1.175, 1.235), "dark", "head")
    # teeth (bone) hanging over the maw
    for tx in (-0.075, -0.025, 0.025, 0.075):
        b.add(M.prism(0.020, 0.003, 0.0, 0.055, 4), "bone", "head",
              M.place(tx, -0.325, 1.175, rx=180.0))
    # pale spectre eyes
    b.add(M.ball(0.036, 1), "spectre", "head", M.place(0.085, -0.325, 1.315))
    b.add(M.ball(0.036, 1), "spectre", "head", M.place(-0.085, -0.325, 1.315))
    return b


if __name__ == "__main__":
    M.finish(NAME, build(), REQUIRED)
