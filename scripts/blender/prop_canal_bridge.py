"""
scripts/blender/prop_canal_bridge.py - T0142 - the HIGH arched canal bridge pair.

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/prop_canal_bridge.py
  node scripts/convert-3d-model.js assets/models/prop_canal_bridge.glb
  node scripts/convert-3d-model.js assets/models/prop_canal_bridge_ramp.glb

T0142 rebuilds the T0090 arch as a TALL two-mesh crossing (1 tile = 1 unit,
origin tile-centre at ground level, front Blender -Y, walk axis along Y):

  * `prop_canal_bridge`        the raised mid-span tile: a barrel arch whose
    interior crown sits at +0.64 u - a 0.99 u clearance over the -0.35 water
    plane (acceptance: >= 0.95 u) - carrying a flat stone deck whose walk
    surface is +0.70 u, stone parapets with caps and timber kerbs.
  * `prop_canal_bridge_ramp`    the end tile: a 35-degree sloped stone slab
    ramping the walk surface 0 u at the LOW (bank) end (Blender -Y, front) up
    to +0.70 u at the inner edge, with matching sloped parapet walls, timber
    kerbs, a bank footing at the foot and no arch (boats stay clear of the
    crossings per T0144; the ramp's inner edge rests on the mid-span pier).

GEOMETRY PICK (auto-pick, logged in SESSION_STATE): the ticket lists BOTH a
+0.40 u walk surface AND a >= 0.95 u interior crown over the -0.35 water -
mathematically exclusive (a +0.40 deck can only open ~0.69 u). The >= 0.95 u
acceptance criterion (also the number T0144's boat math cites) wins: flat deck
walk +0.70 u, ramp 0 -> +0.70 u. T0143 derives its mount offsets from the
mesh, so no Dev 1 pin breaks.

Slots: stone / stone_dark / wood (same as T0090). <= 600 tris each, no clips.
"""

import math
import os
import sys

from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bld_kit as K

SLOTS = ("stone", "stone_dark", "wood")
SLOT_GREY = {"stone": 0.52, "stone_dark": 0.30, "wood": 0.40}
TRI_BUDGET = 600

WATER_Z = -0.35          # the game's water plane (STEP.WATER)
DECK_TOP = 0.70          # the raised walk surface
SLAB_H = 0.06            # deck slab thickness
SOFFIT = DECK_TOP - SLAB_H      # 0.64 -> 0.99 u clearance over the water
SPRING_Z = 0.02          # the arch springs just above the bank/water line
R_INT = SOFFIT - SPRING_Z       # 0.62 interior radius: crown = spring + R_INT


def build_bridge():
    b = K.Builder("prop_canal_bridge")
    # abutment piers at both walk ends: battered footing rising out of the
    # water + a shaft up to the soffit (the ramp's inner edge rests on these)
    for sy in (0.44, -0.44):
        b.add(K.taper(0.50, 0.10, 0.47, 0.085, WATER_Z, 0.12), "stone_dark",
              K.at(0.0, sy, 0.0))
        b.add(K.cube(0.47, 0.085, (SOFFIT - 0.12) * 0.5), "stone",
              K.at(0.0, sy, 0.12 + (SOFFIT - 0.12) * 0.5))
    # seven-segment barrel arch ring (mid radius R_INT + 0.055), the crown
    # stone a proud dark keystone; interior crown = SPRING_Z + R_INT = SOFFIT
    r_mid = R_INT + 0.055
    for deg in (12.0, 38.0, 64.0, 90.0, 116.0, 142.0, 168.0):
        a = math.radians(deg)
        m = (Matrix.Translation((0.0, r_mid * math.cos(a), SPRING_Z + r_mid * math.sin(a)))
             @ Matrix.Rotation(a, 4, "X"))
        if deg == 90.0:
            b.add(K.cube(0.5, 0.066, 0.085), "stone_dark", m)
        else:
            b.add(K.cube(0.5, 0.058, 0.075), "stone", m)
    # spandrel side walls over the ring, springing line to deck underside
    for sx in (0.44, -0.44):
        b.add(K.cube(0.06, 0.52, (SOFFIT - 0.29) * 0.5), "stone",
              K.at(sx, 0.0, 0.29 + (SOFFIT - 0.29) * 0.5))
    # the deck slab (walk surface DECK_TOP)
    b.add(K.cube(0.5, 0.52, SLAB_H * 0.5), "stone", K.at(0.0, 0.0, DECK_TOP - SLAB_H * 0.5))
    # stone parapets with sloped caps + timber kerbs
    for sx in (0.435, -0.435):
        b.add(K.cube(0.065, 0.52, 0.08), "stone_dark", K.at(sx, 0.0, DECK_TOP + 0.08))
        b.add(K.cube(0.085, 0.52, 0.015), "stone", K.at(sx, 0.0, DECK_TOP + 0.175))
    b.add(K.cube(0.03, 0.52, 0.015), "wood", K.at(0.32, 0.0, DECK_TOP + 0.015))
    b.add(K.cube(0.03, 0.52, 0.015), "wood", K.at(-0.32, 0.0, DECK_TOP + 0.015))
    return b


def build_ramp():
    b = K.Builder("prop_canal_bridge_ramp")
    # the sloped slab: top surface runs (y -0.5, z 0) -> (y +0.5, z DECK_TOP)
    rise = DECK_TOP
    run = 1.0
    ang = math.atan2(rise, run)                       # ~35 deg
    slope_len = math.hypot(run, rise)                 # ~1.22
    mid_z = rise * 0.5 - (SLAB_H * 0.5) / math.cos(ang)
    rot = Matrix.Rotation(ang, 4, "X")                # +Y end rises
    b.add(K.cube(0.5, slope_len * 0.5, SLAB_H * 0.5), "stone",
          Matrix.Translation((0.0, 0.0, mid_z)) @ rot)
    # bank footing at the LOW (front, -Y) end so the ramp foot seats flush
    b.add(K.cube(0.5, 0.07, 0.05), "stone_dark", K.at(0.0, -0.47, 0.025))
    # sloped parapet walls + timber kerbs riding the slab (local Z offsets)
    for sx in (0.44, -0.44):
        b.add(K.cube(0.05, slope_len * 0.5, 0.10), "stone_dark",
              Matrix.Translation((sx, 0.0, mid_z)) @ rot @ Matrix.Translation((0.0, 0.0, SLAB_H * 0.5 + 0.10)))
    for sx in (0.32, -0.32):
        b.add(K.cube(0.03, slope_len * 0.5, 0.015), "wood",
              Matrix.Translation((sx, 0.0, mid_z)) @ rot @ Matrix.Translation((0.0, 0.0, SLAB_H * 0.5 + 0.0075)))
    # an arch springer under the inner edge ties the ramp to the barrel
    a = math.radians(150.0)
    m = (Matrix.Translation((0.0, (R_INT + 0.055) * math.cos(a), SPRING_Z + (R_INT + 0.055) * math.sin(a)))
         @ Matrix.Rotation(a, 4, "X"))
    b.add(K.cube(0.47, 0.058, 0.075), "stone", m)
    return b


def export(builder):
    """Fresh scene -> one mesh -> assets/models/<name>.glb -> report."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = K.build_materials(SLOTS, SLOT_GREY)
    builder.to_object(mats)
    out_glb = os.path.join(K.DIR, builder.name + ".glb")
    bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    return K.report(out_glb, builder.name, SLOTS, TRI_BUDGET)


if __name__ == "__main__":
    import bpy
    export(build_bridge())
    export(build_ramp())

