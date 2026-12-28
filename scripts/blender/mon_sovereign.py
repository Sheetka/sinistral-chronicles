r"""
scripts/blender/mon_sovereign.py - T0137 - mon_sovereign v2: The False
Demiurge (hollow_sovereign, D215 shape: sovereign).

  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" ^
      --background --python scripts/blender/mon_sovereign.py

  node scripts/convert-3d-model.js assets/models/mon_sovereign.glb

A tall crowned dread-lord (bible 14.12 sovereign row, boss scale ~2.35 u):
floor-length dark robe over a brass waist belt, a broad dark shoulder mantle
with brass shoulder crowns + neck collar ring, a long dark cloak down the
back, blight tendrils growing from the back / chest, a gaunt pale skull-mask
under a brass crown ring of five spikes, pale spectre eyes and blight jaw
tendrils, the left arm hanging in a gaunt claw and the RIGHT arm raised in
command.  Rigid weights on the shared 17-bone MonsterRig; slots dark + crown
+ blight + bone + spectre; clips idle . walk . attack . cast . hit; <= 2000
tris.  Top ~2.35 u (crown apex).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import mon_kit as M

NAME = "mon_sovereign"
REQUIRED = ("dark", "crown", "blight")


def build():
    b = M.Builder(NAME)
    # ---- robe hem spread on the ground (root) ----
    b.add(M.loft([
        (0.000, 0.500, 0.470, 0.0, 0.020),
        (0.160, 0.470, 0.430, 0.0, 0.020),
        (0.360, 0.410, 0.370, 0.0, 0.020),
    ], sides=12), "dark", "root")
    # ---- lower robe (hip) + brass waist belt (crown) ----
    b.add(M.loft([
        (0.320, 0.400, 0.360, 0.0, 0.020),
        (0.560, 0.360, 0.310, 0.0, 0.010),
        (0.800, 0.310, 0.255, 0.0, 0.000),
    ], sides=12), "dark", "hip")
    b.add(M.loft([
        (0.780, 0.316, 0.262, 0.0, 0.000),
        (0.850, 0.318, 0.264, 0.0, 0.000),
    ], sides=12), "crown", "hip")
    # ---- mid robe (spine) + blight tendrils rising from the back ----
    b.add(M.loft([
        (0.800, 0.310, 0.255, 0.0, 0.000),
        (1.000, 0.300, 0.245, 0.0, 0.000),
        (1.180, 0.320, 0.250, 0.0, 0.000),
    ], sides=12), "dark", "spine")
    for s, tilt in ((1.0, 18.0), (-1.0, -14.0)):
        b.add(M.prism(0.045, 0.006, 0.0, 0.340, 4), "blight", "spine",
              M.place(s * 0.200, 0.200, 1.000, rx=-36.0, ry=s * tilt))
    # ---- broad shoulder mantle (chest) ----
    b.add(M.loft([
        (1.120, 0.330, 0.250, 0.0, 0.000),
        (1.300, 0.430, 0.290, 0.0, 0.010),
        (1.440, 0.410, 0.275, 0.0, 0.010),
        (1.540, 0.230, 0.185, 0.0, 0.000),
    ], sides=12), "dark", "chest")
    # blight chest spikes + brass shoulder crowns + brass collar ring
    for s in (1.0, -1.0):
        b.add(M.prism(0.050, 0.006, 0.0, 0.300, 4), "blight", "chest",
              M.place(s * 0.260, -0.160, 1.340, rx=118.0, ry=-s * 18.0))
    b.add(M.box(-0.140, 0.140, -0.110, 0.110, 0.000, 0.070), "crown", "chest",
          M.place(0.400, 0.010, 1.420, rz=14.0))
    b.add(M.box(-0.140, 0.140, -0.110, 0.110, 0.000, 0.070), "crown", "chest",
          M.place(-0.400, 0.010, 1.420, rz=-14.0))
    b.add(M.loft([
        (1.500, 0.185, 0.155, 0.0, 0.000),
        (1.560, 0.165, 0.140, 0.0, 0.000),
    ], sides=12), "crown", "chest")
    # ---- long cloak down the back (chest) ----
    b.add(M.loft([
        (0.040, 0.560, 0.050, 0.0, 0.380),
        (0.460, 0.510, 0.055, 0.0, 0.340),
        (0.900, 0.460, 0.060, 0.0, 0.300),
        (1.300, 0.420, 0.065, 0.0, 0.240),
    ], sides=10), "dark", "chest")
    # ---- head: collar, gaunt skull-mask, brass crown ring + spikes ----
    b.add(M.loft([
        (1.480, 0.150, 0.130, 0.0, 0.000),
        (1.640, 0.120, 0.110, 0.0, 0.000),
    ], sides=10), "dark", "head")
    b.add(M.loft([
        (1.620, 0.115, 0.110, 0.0, -0.020),
        (1.720, 0.165, 0.150, 0.0, -0.020),
        (1.860, 0.175, 0.155, 0.0, -0.010),
        (1.960, 0.130, 0.115, 0.0, 0.000),
        (2.020, 0.060, 0.050, 0.0, 0.000),
    ], sides=12), "bone", "head")
    b.add(M.loft([
        (2.000, 0.190, 0.175, 0.0, 0.000),
        (2.075, 0.200, 0.185, 0.0, 0.000),
        (2.120, 0.180, 0.165, 0.0, 0.000),
    ], sides=12), "crown", "head")
    for (cx_, cy_, rx_, ry_, h_) in (
        (0.000, 0.000, 0.0, 0.0, 0.230),
        (0.140, 0.000, 0.0, 26.0, 0.170),
        (-0.140, 0.000, 0.0, -26.0, 0.170),
        (0.000, 0.140, -26.0, 0.0, 0.170),
        (0.000, -0.140, 26.0, 0.0, 0.170),
    ):
        b.add(M.prism(0.040, 0.004, 0.0, h_, 4), "crown", "head",
              M.place(cx_, cy_, 2.115, rx=rx_, ry=ry_))
    b.add(M.ball(0.032, 1), "spectre", "head", M.place(0.070, -0.155, 1.915))
    b.add(M.ball(0.032, 1), "spectre", "head", M.place(-0.070, -0.155, 1.915))
    for k in (-1, 0, 1):
        b.add(M.prism(0.028, 0.004, 0.0, 0.160, 4), "blight", "head",
              M.place(k * 0.060, -0.100, 1.660, rx=176.0, ry=-k * 10.0))
    # ---- left arm: hangs in a gaunt claw (upperarm / lowerarm / hand) ----
    b.add(M.loft([
        (0.980, 0.100, 0.110, 0.520, -0.020),
        (1.180, 0.125, 0.130, 0.475, 0.000),
        (1.360, 0.145, 0.145, 0.440, 0.000),
    ], sides=10), "dark", "upperarm_l")
    b.add(M.loft([
        (0.660, 0.080, 0.090, 0.545, -0.040),
        (0.820, 0.100, 0.105, 0.530, -0.030),
        (0.990, 0.105, 0.110, 0.520, -0.020),
    ], sides=10), "dark", "lowerarm_l")
    b.add(M.ball(0.080, 1), "dark", "hand_l", M.place(0.555, -0.060, 0.630, sx=0.9, sz=1.1))
    for k in (-1, 1):
        b.add(M.prism(0.028, 0.004, 0.0, 0.150, 4), "blight", "hand_l",
              M.place(0.555 + k * 0.050, -0.085, 0.575, rx=178.0, ry=-k * 8.0))
    # ---- right arm: raised in command ----
    b.add(M.loft([
        (1.500, 0.105, 0.115, -0.565, -0.050),
        (1.660, 0.120, 0.128, -0.525, -0.020),
        (1.800, 0.130, 0.135, -0.480, 0.000),
    ], sides=10), "dark", "upperarm_r")
    b.add(M.loft([
        (1.760, 0.100, 0.105, -0.560, -0.100),
        (1.930, 0.105, 0.110, -0.545, -0.090),
        (2.070, 0.095, 0.100, -0.530, -0.080),
    ], sides=10), "dark", "lowerarm_r")
    b.add(M.ball(0.078, 1), "dark", "hand_r", M.place(-0.528, -0.080, 2.135, sz=1.1))
    for k in (-1, 1):
        b.add(M.prism(0.028, 0.004, 0.0, 0.140, 4), "blight", "hand_r",
              M.place(-0.528 + k * 0.050, -0.090, 2.180, rx=-14.0, ry=k * 14.0))
    return b


if __name__ == "__main__":
    M.finish(NAME, build(), REQUIRED, width=0.0)
