r"""
scripts/blender/mon_behemoth.py - T0137 - mon_behemoth v2: Calcified Choir
(ossuary_behemoth, D215 shape: brute).

  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" ^
      --background --python scripts/blender/mon_behemoth.py

  node scripts/convert-3d-model.js assets/models/mon_behemoth.glb

A hunch-shouldered ossuary brute (bible 14.12 brute row): short thick bone
legs over blight shins, broad pelvis, a blighted gut sac, a huge bone
shoulder hump carrying three tilted ossuary slabs, blight sacs + rib spikes,
a low thrust-forward skull with a blight jaw, two bone tusks and dark eye
sockets, and two heavy knuckle-walking arms (bone boulders for fists, bone
bracers, blight sinew forearms, claws).  Rigid weights on the shared 17-bone
MonsterRig; slots bone + blight + dark; clips idle . walk . attack . cast .
hit; <= 2000 tris.  Top ~1.56 u, ~1.3 u wide (SIZE.monster 1.4 class).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import mon_kit as M

NAME = "mon_behemoth"
REQUIRED = ("bone", "blight", "dark")


def build():
    b = M.Builder(NAME)
    # ---- short thick legs: bone thigh, blight shin, bone foot + talons ----
    for side, s in (("l", 1.0), ("r", -1.0)):
        lx = s * 0.220
        b.add(M.loft([
            (0.360, 0.135, 0.140, lx, 0.020),
            (0.520, 0.160, 0.170, lx, 0.020),
            (0.700, 0.170, 0.185, lx, 0.030),
        ], sides=10), "bone", "thigh_" + side)
        b.add(M.loft([
            (0.100, 0.110, 0.115, lx, 0.010),
            (0.250, 0.130, 0.135, lx, 0.000),
            (0.395, 0.140, 0.145, lx, 0.010),
        ], sides=10), "blight", "shin_" + side)
        b.add(M.box(-0.140, 0.140, -0.280, 0.030, 0.000, 0.105), "bone", "foot_" + side,
              M.place(lx, 0.0, 0.0))
        for k in (-1, 1):
            b.add(M.prism(0.042, 0.006, 0.0, 0.160, 4), "bone", "foot_" + side,
                  M.place(lx + k * 0.085, -0.240, 0.070, rx=104.0, rz=k * -10.0))
    # ---- broad pelvis (hip) + blight sacs ----
    b.add(M.loft([
        (0.600, 0.340, 0.250, 0.0, 0.030),
        (0.760, 0.370, 0.275, 0.0, 0.030),
        (0.900, 0.340, 0.255, 0.0, 0.020),
    ], sides=12), "bone", "hip")
    b.add(M.ball(0.130, 1), "blight", "hip", M.place(0.300, 0.120, 0.700, sz=0.90))
    b.add(M.ball(0.110, 1), "blight", "hip", M.place(-0.310, 0.100, 0.680, sz=0.90))
    # ---- belly core (spine) + hanging blight gut ----
    b.add(M.loft([
        (0.860, 0.330, 0.250, 0.0, 0.010),
        (1.010, 0.370, 0.275, 0.0, -0.010),
        (1.150, 0.360, 0.270, 0.0, 0.000),
    ], sides=12), "bone", "spine")
    b.add(M.loft([
        (0.760, 0.180, 0.130, 0.0, -0.190),
        (0.920, 0.215, 0.165, 0.0, -0.220),
        (1.060, 0.190, 0.140, 0.0, -0.200),
    ], sides=10), "blight", "spine")
    # ---- shoulder hump (chest), tilted ossuary slabs, blight sacs ----
    b.add(M.loft([
        (1.110, 0.360, 0.270, 0.0, 0.020),
        (1.240, 0.460, 0.310, 0.0, 0.060),
        (1.360, 0.420, 0.290, 0.0, 0.100),
        (1.440, 0.270, 0.200, 0.0, 0.100),
    ], sides=12), "bone", "chest")
    b.add(M.box(-0.260, 0.260, -0.105, 0.105, 0.000, 0.080), "bone", "chest",
          M.place(0.000, 0.200, 1.345, rx=-10.0, rz=3.0))
    b.add(M.box(-0.200, 0.200, -0.090, 0.090, 0.000, 0.070), "bone", "chest",
          M.place(0.040, 0.240, 1.430, rx=-16.0, rz=-7.0))
    b.add(M.box(-0.140, 0.140, -0.075, 0.075, 0.000, 0.060), "bone", "chest",
          M.place(-0.030, 0.290, 1.500, rx=-24.0, rz=10.0))
    b.add(M.ball(0.115, 1), "blight", "chest", M.place(0.300, 0.160, 1.320, sz=0.85))
    b.add(M.ball(0.100, 1), "blight", "chest", M.place(-0.320, 0.140, 1.300, sz=0.85))
    b.add(M.ball(0.085, 1), "blight", "chest", M.place(0.100, 0.340, 1.420, sz=0.85))
    # ---- rib spikes along both flanks (bone) ----
    for k, (rz_, rr) in enumerate(((1.240, 22.0), (1.150, 32.0))):
        for s in (1.0, -1.0):
            b.add(M.prism(0.045, 0.006, 0.0, 0.240, 4), "bone",
                  "chest" if k == 0 else "spine",
                  M.place(s * 0.400, 0.020, rz_, ry=s * rr, rx=-8.0))
    # ---- low thrust-forward skull (head) + blight jaw + tusks + sockets ----
    b.add(M.loft([
        (1.060, 0.175, 0.160, 0.0, -0.300),
        (1.160, 0.205, 0.190, 0.0, -0.340),
        (1.255, 0.170, 0.155, 0.0, -0.330),
    ], sides=10), "bone", "head")
    b.add(M.loft([
        (1.000, 0.150, 0.120, 0.0, -0.360),
        (1.070, 0.170, 0.140, 0.0, -0.370),
        (1.115, 0.155, 0.125, 0.0, -0.360),
    ], sides=10), "blight", "head")
    for s in (1.0, -1.0):
        b.add(M.prism(0.040, 0.006, 0.0, 0.220, 4), "bone", "head",
              M.place(s * 0.125, -0.420, 1.040, rx=40.0, ry=-s * 12.0))
        b.add(M.ball(0.038, 1), "dark", "head", M.place(s * 0.085, -0.500, 1.190))
    # ---- heavy knuckle-walking arms (upperarm / lowerarm / hand) ----
    for side, s in (("l", 1.0), ("r", -1.0)):
        sx_ = s * 0.470
        b.add(M.ball(0.185, 1), "bone", "upperarm_" + side,
              M.place(sx_, 0.040, 1.240, sx=1.0, sy=1.05, sz=0.95))
        b.add(M.box(-0.155, 0.155, -0.135, 0.135, 0.000, 0.075), "bone", "upperarm_" + side,
              M.place(sx_, 0.020, 1.335, rz=s * -16.0, rx=-6.0))
        b.add(M.loft([
            (0.760, 0.115, 0.120, sx_, -0.060),
            (0.980, 0.135, 0.140, sx_ + s * 0.020, -0.030),
            (1.180, 0.150, 0.150, sx_ + s * 0.020, 0.000),
        ], sides=10), "bone", "upperarm_" + side)
        b.add(M.loft([
            (0.330, 0.110, 0.125, sx_ + s * 0.010, -0.070),
            (0.520, 0.135, 0.145, sx_ + s * 0.020, -0.070),
            (0.740, 0.130, 0.140, sx_, -0.060),
        ], sides=10), "blight", "lowerarm_" + side)
        b.add(M.box(-0.105, 0.105, -0.085, 0.085, 0.000, 0.060), "bone", "lowerarm_" + side,
              M.place(sx_ + s * 0.020, -0.020, 0.560, rx=-4.0))
        b.add(M.ball(0.165, 1), "bone", "hand_" + side,
              M.place(sx_ + s * 0.010, -0.120, 0.175, sx=1.10, sy=1.25, sz=0.95))
        for k in (-1, 1):
            b.add(M.prism(0.045, 0.008, 0.0, 0.150, 4), "bone", "hand_" + side,
                  M.place(sx_ + s * 0.010 + k * 0.075, -0.280, 0.185, rx=102.0, rz=k * -8.0))
    return b


if __name__ == "__main__":
    M.finish(NAME, build(), REQUIRED, width=0.0)
