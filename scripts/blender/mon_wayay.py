r"""
scripts/blender/mon_wayay.py - T0137 stretch - mon_wayay v2: the Wayay
(wayay, D215 shape: spirit).

  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" ^
      --background --python scripts/blender/mon_wayay.py

  node scripts/convert-3d-model.js assets/models/mon_wayay.glb

The floating crescent water-spirit companion (bible 14.12 spirit row):
a trailing wisp tail, a two-ring body orb, two swept trailing fins, an
8-block brass halo ring and two dark eyes.  Rigid weights on the shared
17-bone MonsterRig; slots spectre + body + crown + dark; clips idle . walk .
attack . cast . hit; <= 2000 tris; bevel width=0 (pure smooth + weighted
normals - the organic char-pair v2 precedent).  Dev 1 re-enables the
species->model mapping in monsterPlaceholders.js on merge (T43 revert).
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import mon_kit as M

NAME = "mon_wayay"
REQUIRED = ("spectre", "body", "crown", "dark")


def build():
    b = M.Builder(NAME)
    # ---- trailing wisp tail (root) ----
    b.add(M.loft([
        (0.060, 0.040, 0.030, 0.0, 0.060),
        (0.240, 0.110, 0.060, 0.0, 0.040),
        (0.460, 0.170, 0.090, 0.0, 0.020),
    ], sides=10), "spectre", "root")
    # ---- two-ring body orb (hip + spine + chest) ----
    b.add(M.loft([
        (0.420, 0.210, 0.190, 0.0, 0.000),
        (0.600, 0.260, 0.230, 0.0, 0.000),
        (0.760, 0.270, 0.240, 0.0, 0.000),
    ], sides=12), "body", "hip")
    b.add(M.loft([
        (0.740, 0.275, 0.245, 0.0, 0.000),
        (0.900, 0.290, 0.255, 0.0, 0.000),
        (1.040, 0.210, 0.190, 0.0, 0.000),
    ], sides=12), "body", "spine")
    b.add(M.loft([
        (1.020, 0.190, 0.170, 0.0, 0.000),
        (1.140, 0.120, 0.110, 0.0, 0.000),
    ], sides=12), "body", "chest")
    # ---- two swept trailing fins (chest) ----
    for side, s in (("l", 1.0), ("r", -1.0)):
        b.add(M.loft([
            (0.000, 0.030, 0.020, 0.0, 0.0),
            (0.180, 0.130, 0.024, 0.0, 0.0),
            (0.400, 0.150, 0.018, 0.0, 0.0),
            (0.520, 0.050, 0.008, 0.0, 0.0),
        ], sides=8), "spectre", "chest",
              M.place(s * 0.160, 0.020, 0.980, ry=s * 58.0, rx=-6.0))
    # ---- the brass halo ring (crown): 8 arc blocks in the XZ plane ----
    for k in range(8):
        a = 360.0 * k / 8.0
        rad = math.radians(a)
        b.add(M.box(-0.140, 0.140, -0.032, 0.032, -0.024, 0.024), "crown", "head",
              M.place(0.345 * math.cos(rad), 0.000, 1.020 + 0.345 * math.sin(rad), ry=a + 90.0))
    # ---- dark eyes on the core front ----
    b.add(M.ball(0.034, 1), "dark", "head", M.place(0.075, -0.235, 0.930))
    b.add(M.ball(0.034, 1), "dark", "head", M.place(-0.075, -0.235, 0.930))
    return b


if __name__ == "__main__":
    M.finish(NAME, build(), REQUIRED, width=0.0)
