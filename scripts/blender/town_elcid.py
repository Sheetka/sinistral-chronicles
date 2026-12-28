"""
scripts/blender/town_elcid.py - E35-L4 "Gatekeepers" (D217 rework, 2026-12-18)
- the Elcid Village town model. T0133 look pass (2026-12-28): the flat grey
slab becomes carved stone - battered base courses, proud string courses,
sloped merlon caps, buttresses + corner piers, a 7-stone voussoir arch with
keystone, iron-banded timber doors, a metal portcullis, wall torches, larger
framed ember windows, corbelled tower crowns and moss at the wall base.

Authoring script for assets/models/town_elcid.glb. Scripted modelling only
(D140): run headless from the repo root -

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/town_elcid.py

then embed it for the no-server game (D125):

  node scripts/convert-3d-model.js assets/models/town_elcid.glb

What it builds (bible 14.5, T0108 / T0133): `town_elcid` - ONE flat-shaded
mesh, origin on the ground at footprint centre (0, 0, 0), +Z up (the glTF
exporter turns it +Y), 1 tile = 1 unit: a walled town block exactly 3 u wide
(X) x 2 u deep (Y) on a dark battered plinth. Front face on Blender -Y
(glTF +Z, south down col 27): the curtain wall (1.1 u front - battered base
course, stone body, string course, sloped-cap merlons), the central gatehouse
(block to 1.40 u, corbelled crown, parapet merlons to 1.70 u) with a dark
recess behind a 7-stone voussoir arch + keystone, jamb stones, a 0.6 u `wood`
double door with `metal` iron bands, a `metal` portcullis in the arch head,
two `ember` wall torches, two flanking towers (apex 2.06 u) with battered
skirt, tapered shaft, string band, corbelled crown, pyramid roof and two
framed `ember` windows on the front, two buttresses beside the gatehouse +
two corner piers, and two steep pitched-roof halls (ridges 1.32 / 1.18 u)
rising behind the wall. `moss` tufts hug the wall base.
  * named materials = the renderer's tint slots: `stone` - `stone_dark` -
    `wood` - `ember` - `metal` - `moss` (the game swaps every material by name
    for the palette colour; the renderer gives the `ember` parts an emissive
toon material + an additive halo quad - world3d.js, T0133)

Why the angles matter: the renderer shades flat faces with a 6-step toon
gradient built from dot(N, L), so a box of flat planes reads as one value.
Battered bases, tapered shafts, sloped caps and the arc of voussoirs give the
light something to step across.

Blender axes: X = width (left-right), -Y = FRONT (south, door side), +Z = up.
"""

import json
import math
import os
import struct

import bpy
import bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DIR = os.path.join(ROOT, "assets", "models")
OUT_GLB = os.path.join(DIR, "town_elcid.glb")

NAME = "town_elcid"
SLOTS = ("stone", "stone_dark", "wood", "ember", "metal", "moss")
SLOT_GREY = {"stone": 0.50, "stone_dark": 0.30, "wood": 0.42, "ember": 0.86,
             "metal": 0.62, "moss": 0.40}
TRI_BUDGET = 2000


# --- primitives: (verts, faces) with outward winding -------------------------
def cube(hx, hy, hz):
    """A box centred on the origin with half-sizes (hx, hy, hz)."""
    x, y, z = hx, hy, hz
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def taper(bx, by, tx, ty, z0, z1):
    """A tapered box (frustum): bottom half-sizes bx, by at z0, top tx, ty at
    z1 - the battered bases, tapered shafts and sloped caps (T0133)."""
    v = [(-bx, -by, z0), (bx, -by, z0), (bx, by, z0), (-bx, by, z0),
         (-tx, -ty, z1), (tx, -ty, z1), (tx, ty, z1), (-tx, ty, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7),
         (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def prism(r0, r1, z0, z1, sides, cx=0.0, cy=0.0):
    """An n-gon prism / cone along +Z (r0 at z0, r1 at z1; r1 = 0 -> a point)."""
    v = []
    for i in range(sides):
        a = 2.0 * math.pi * i / sides
        v.append((cx + r0 * math.cos(a), cy + r0 * math.sin(a), z0))
    f = [tuple(reversed(range(sides)))]
    if r1 <= 0.0:
        v.append((cx, cy, z1))
        apex = len(v) - 1
        for i in range(sides):
            f.append((i, (i + 1) % sides, apex))
        return v, f
    for i in range(sides):
        a = 2.0 * math.pi * i / sides
        v.append((cx + r1 * math.cos(a), cy + r1 * math.sin(a), z1))
    f.append(tuple(range(sides, 2 * sides)))
    for i in range(sides):
        j = (i + 1) % sides
        f.append((i, j, sides + j, sides + i))
    return v, f


def at(x, y, z, sx=1.0, sy=1.0, sz=1.0):
    """Translate + scale."""
    return Matrix.Translation((x, y, z)) @ Matrix.Diagonal((sx, sy, sz, 1.0))


def gable(hx, hy, z0, z1):
    """A pitched ridge roof along X: base x +/-hx, y +/-hy at z0, ridge at y=0
    and height z1 (a watertight 5-face shell: soffit, two slopes, two gables)."""
    v = [(-hx, -hy, z0), (hx, -hy, z0), (hx, hy, z0), (-hx, hy, z0),
         (-hx, 0.0, z1), (hx, 0.0, z1)]
    f = [(3, 2, 1, 0),        # soffit (faces down)
         (0, 1, 5, 4),        # south slope (Blender -Y, the camera side)
         (2, 3, 4, 5),        # north slope
         (1, 2, 5),           # east gable triangle
         (3, 0, 4)]           # west gable triangle
    return v, f

# --- the mesh builder --------------------------------------------------------
class Builder(object):
    """Accumulates flat-shaded parts into ONE mesh: vertices, faces and a
    material slot name per face."""

    def __init__(self, name):
        self.name = name
        self.verts = []
        self.faces = []
        self.face_mat = []

    def add(self, part, material, matrix=None):
        verts, faces = part
        base = len(self.verts)
        for p in verts:
            q = Vector(p)
            if matrix is not None:
                q = matrix @ q
            self.verts.append((q.x, q.y, q.z))
        for fc in faces:
            self.faces.append(tuple(base + i for i in fc))
            self.face_mat.append(material)
        return self

    def to_object(self, mats):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts, [], self.faces)
        me.update()
        used = []
        for m in self.face_mat:
            if m not in used:
                used.append(m)
        for m in used:
            me.materials.append(mats[m])
        for poly, m in zip(me.polygons, self.face_mat):
            poly.material_index = used.index(m)
            poly.use_smooth = False
        # every part is its own island, so recalc gives each shell outward normals
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        obj = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(obj)
        return obj


def build_materials():
    mats = {}
    for name in SLOTS:
        m = bpy.data.materials.new(name)
        g = SLOT_GREY[name]
        m.diffuse_color = (g, g, g, 1.0)
        mats[name] = m
    return mats


# --- the town ------------------------------------------------------------------
def build_town():
    """A walled town block 3 u wide (X) x 2 u deep (Y) - T0108 (user pick:
    Option A, the refined walled town gate) with the T0133 look pass: battered
    base courses + string courses + sloped merlon caps on the curtain wall,
    buttresses + corner piers, tapered towers with corbelled crowns + framed
    ember windows, a gatehouse with a voussoir arch + keystone, iron-banded
    timber doors, a portcullis and wall torches, moss at the base. Origin at
    footprint centre (0, 0, 0), ground level; x -1.5..1.5, y -1.0..1.0 (the
    arch parts stand ~0.07 proud of the door plane, as in the D217 build)."""
    b = Builder(NAME)
    rot45 = Matrix.Rotation(math.radians(45.0), 4, "Z")

    def rot_y(deg):
        return Matrix.Rotation(math.radians(deg), 4, "Y")

    # 0) the plinth: a battered stone_dark skirt, wider at the ground. The
    #    sloped faces are the point - the 6-step toon gradient only steps on a
    #    normal change, so a battered base is what makes the block read stone.
    b.add(taper(1.50, 1.00, 1.43, 0.94, 0.00, 0.12), "stone_dark", at(0.0, 0.0, 0.0))

    # 1) the curtain wall ring - front (-Y), sides (+-X), back (+Y): battered
    #    base course, stone body, proud stone_dark string course, and
    #    sloped-cap merlons (a flat merlon never catches a second band).
    b.add(taper(1.46, 0.10, 1.43, 0.075, 0.12, 0.42), "stone_dark", at(0.0, -0.90, 0.0))
    b.add(cube(1.43, 0.065, 0.34), "stone", at(0.0, -0.90, 0.76))
    b.add(taper(1.46, 0.085, 1.44, 0.07, 0.97, 1.07), "stone_dark", at(0.0, -0.90, 0.0))
    for mx in (-0.77, 0.77):
        b.add(cube(0.085, 0.06, 0.065), "stone", at(mx, -0.905, 1.165))
        b.add(taper(0.092, 0.068, 0.04, 0.028, 1.23, 1.30), "stone_dark", at(mx, -0.905, 0.0))
    for s in (-1.0, 1.0):
        b.add(taper(0.10, 1.0, 0.075, 0.95, 0.12, 0.42), "stone_dark", at(s * 1.43, 0.0, 0.0))
        b.add(cube(0.065, 0.95, 0.29), "stone", at(s * 1.43, 0.0, 0.71))
        b.add(taper(0.085, 0.98, 0.07, 0.95, 0.87, 0.97), "stone_dark", at(s * 1.43, 0.0, 0.0))
        for my in (-0.62, 0.0, 0.62):
            b.add(cube(0.06, 0.095, 0.06), "stone", at(s * 1.43, my, 1.06))
            b.add(taper(0.068, 0.105, 0.028, 0.045, 1.12, 1.19), "stone_dark", at(s * 1.43, my, 0.0))
    b.add(taper(1.46, 0.10, 1.43, 0.075, 0.12, 0.42), "stone_dark", at(0.0, 0.90, 0.0))
    b.add(cube(1.43, 0.065, 0.29), "stone", at(0.0, 0.90, 0.71))
    b.add(taper(1.46, 0.085, 1.44, 0.07, 0.87, 0.97), "stone_dark", at(0.0, 0.90, 0.0))
    for mx in (-1.2, -0.6, 0.0, 0.6, 1.2):
        b.add(cube(0.11, 0.06, 0.06), "stone", at(mx, 0.905, 1.06))
        b.add(taper(0.118, 0.068, 0.055, 0.028, 1.12, 1.18), "stone_dark", at(mx, 0.905, 0.0))

    # 2) the buttresses: two flank the gatehouse, two are the corner piers
    #    (battered stone_dark footing + stone shaft + sloped cap).
    def buttress(x, y, z_top, hw=0.085, hd=0.095, z0=0.12):
        zc = z_top - 0.16
        b.add(taper(hw + 0.03, hd + 0.03, hw, hd, z0, z0 + 0.26), "stone_dark", at(x, y, 0.0))
        b.add(cube(hw, hd, (zc - z0) * 0.5), "stone", at(x, y, (zc + z0) * 0.5))
        b.add(taper(hw, hd, hw * 0.55, hd * 0.45, zc, z_top), "stone_dark", at(x, y, 0.0))

    for s in (-1.0, 1.0):
        buttress(s * 0.58, -0.955, 1.06)
        buttress(s * 1.37, -0.95, 1.36, hw=0.10, hd=0.10)

    # 3) the flanking towers: battered skirt, tapered shaft, string band,
    #    corbelled crown, pyramid roof, two framed ember windows on the front.
    for s in (-1.0, 1.0):
        tx = s * 1.05
        b.add(taper(0.245, 0.245, 0.19, 0.19, 0.12, 0.48), "stone_dark", at(tx, -0.78, 0.0))
        b.add(taper(0.19, 0.19, 0.165, 0.165, 0.48, 1.34), "stone", at(tx, -0.78, 0.0))
        b.add(taper(0.20, 0.20, 0.185, 0.185, 0.90, 0.99), "stone_dark", at(tx, -0.78, 0.0))
        b.add(taper(0.165, 0.165, 0.235, 0.235, 1.34, 1.44), "stone_dark", at(tx, -0.78, 0.0))
        b.add(prism(0.34, 0.0, 1.44, 2.06, 4), "stone_dark",
              Matrix.Translation((tx, -0.78, 0.0)) @ rot45)
        for wz in (0.60, 0.88):
            b.add(cube(0.095, 0.035, 0.15), "stone_dark", at(tx, -0.952, wz))
            b.add(cube(0.058, 0.022, 0.10), "ember", at(tx, -0.97, wz))

    # 4) the gatehouse: base course, battered block, corbelled crown, parapet
    #    merlons, dark recess, two steps, the voussoir arch + keystone, jamb
    #    stones, the timber double door with iron bands, portcullis bars in
    #    the arch head, two wall torches.
    b.add(taper(0.47, 0.135, 0.45, 0.12, 0.12, 0.38), "stone_dark", at(0.0, -0.90, 0.0))
    b.add(taper(0.45, 0.12, 0.42, 0.105, 0.38, 1.40), "stone", at(0.0, -0.90, 0.0))
    b.add(taper(0.42, 0.105, 0.50, 0.14, 1.40, 1.50), "stone_dark", at(0.0, -0.90, 0.0))
    for mx in (-0.32, 0.0, 0.32):
        b.add(cube(0.08, 0.10, 0.07), "stone", at(mx, -0.90, 1.57))
        b.add(taper(0.086, 0.106, 0.035, 0.05, 1.64, 1.70), "stone_dark", at(mx, -0.90, 0.0))
    b.add(cube(0.33, 0.03, 0.40), "stone_dark", at(0.0, -1.005, 0.40))
    b.add(cube(0.44, 0.055, 0.035), "stone_dark", at(0.0, -0.975, 0.035))
    b.add(cube(0.37, 0.05, 0.035), "stone_dark", at(0.0, -0.985, 0.105))
    R_ARCH, Z_SPRING = 0.37, 0.52
    for i in range(7):
        a = 30.0 * i
        cx = R_ARCH * math.cos(math.radians(a))
        cz = Z_SPRING + R_ARCH * math.sin(math.radians(a))
        if i == 3:
            b.add(cube(0.085, 0.045, 0.105), "stone", at(0.0, -1.03, cz + 0.02))
        else:
            b.add(cube(0.085, 0.045, 0.075), "stone_dark",
                  Matrix.Translation((cx, -1.03, cz)) @ rot_y(90.0 - a))
    for s in (-1.0, 1.0):
        b.add(cube(0.06, 0.045, 0.19), "stone_dark", at(s * 0.375, -1.03, 0.33))
    for dx in (-0.15, 0.15):
        b.add(cube(0.14, 0.03, 0.26), "wood", at(dx, -1.02, 0.40))
    for bz in (0.26, 0.54):
        b.add(cube(0.285, 0.012, 0.024), "metal", at(0.0, -1.055, bz))
    b.add(cube(0.012, 0.012, 0.26), "metal", at(0.0, -1.055, 0.40))
    for bx, bh in ((0.0, 0.09), (-0.12, 0.08), (0.12, 0.08), (-0.24, 0.03), (0.24, 0.03)):
        b.add(cube(0.016, 0.02, bh), "metal", at(bx, -1.015, 0.66 + bh))
    b.add(cube(0.25, 0.02, 0.016), "metal", at(0.0, -1.015, 0.70))
    for s in (-1.0, 1.0):
        sx = s * 0.62
        b.add(cube(0.02, 0.05, 0.02), "metal", at(sx, -0.985, 0.90))
        b.add(taper(0.05, 0.04, 0.065, 0.05, 0.90, 0.95), "stone_dark", at(sx, -1.005, 0.0))
        b.add(cube(0.05, 0.04, 0.07), "ember", at(sx, -1.005, 0.99))

    # 5) roof massing behind the wall: two halls with steep pitched roofs
    b.add(cube(0.50, 0.33, 0.35), "stone", at(-0.50, 0.08, 0.35))
    b.add(gable(0.53, 0.36, 0.68, 1.32), "stone_dark", at(-0.50, 0.08, 0.0))
    b.add(cube(0.50, 0.36, 0.32), "stone", at(0.52, 0.12, 0.32))
    b.add(gable(0.53, 0.39, 0.62, 1.18), "stone_dark", at(0.52, 0.12, 0.0))
    b.add(cube(0.07, 0.02, 0.08), "ember", at(-0.50, -0.26, 0.42))
    b.add(cube(0.07, 0.02, 0.08), "ember", at(0.52, -0.25, 0.40))

    # 6) moss / ivy at the wall base: small green tufts break the straight seam
    b.add(cube(0.11, 0.035, 0.12), "moss", at(0.80, -0.99, 0.18))
    b.add(cube(0.10, 0.04, 0.16), "moss", at(-1.30, -0.985, 0.20))
    b.add(cube(0.14, 0.05, 0.09), "moss", at(-1.17, -0.985, 0.11))
    b.add(cube(0.09, 0.03, 0.10), "moss", at(1.22, -1.02, 0.14))
    b.add(cube(0.08, 0.03, 0.09), "moss", at(-1.22, -1.02, 0.16))

    return b


# --- main --------------------------------------------------------------------
def report():
    """Read the GLB back and prove the contract the renderer loads (D125 / D140)."""
    with open(OUT_GLB, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"] // 3
    mats = [m["name"] for m in js.get("materials", [])]
    print("GLB %s  %.1f KB  %d tris" %
          (os.path.basename(OUT_GLB), len(data) / 1024.0, tris))
    print("  meshes %s" % [(m["name"], len(m["primitives"])) for m in js["meshes"]])
    print("  mats   %s" % mats)
    assert len(js["meshes"]) == 1 and js["meshes"][0]["name"] == NAME, "one mesh named " + NAME
    assert sorted(mats) == sorted(SLOTS), "materials must be the tint slots %s" % (SLOTS,)
    assert tris <= TRI_BUDGET, "%d tris over the %d budget" % (tris, TRI_BUDGET)
    assert not js.get("animations"), "a world prop carries no clips"
    print("  OK  (%d / %d tris)" % (tris, TRI_BUDGET))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = build_materials()
    build_town().to_object(mats)
    if not os.path.isdir(DIR):
        os.makedirs(DIR)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB",
                              export_morph=False, export_texcoords=False,
                              export_animations=False)
    report()


if __name__ == "__main__":
    main()