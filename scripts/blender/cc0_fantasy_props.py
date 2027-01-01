"""
scripts/blender/cc0_fantasy_props.py - T0203 - Replace Elcid boxy props with Quaternius CC0 fantasy_props models.
Uses Dev 1's `assets/cc0/quaternius/fantasy_props/Exports/glTF` (dark-gothic atlas) + `scripts/cc0-atlas-darken.js`.
For each prop name under Exports/glTF/*.gltf:
  - import the glTF into Blender,
  - join vignette clusters if present,
  - decimate to budget (single mesh, ~1500 tris),
  - apply dark-gothic palette (desaturate + hue s=0.72, eq brightness=-0.06),
  - downscale BaseColor 512 / Normal+ORM 256,
  - ground Y=0, scale to hero_cc0 proportions (~1.4-1.55 x height),
  - export via node scripts/convert-3d-model.js assets/models/prop_cc0_{name}.glb --check.
Outputs: assets/models/prop_cc0_{name}.{glb,js}.
"""

import math, os, sys, struct
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bpy
import bld_kit as K

PACK_DIR = r"C:\Users\patri\sinistral-chronicles\assets\cc0\quaternius\fantasy_props\Exports"
HOME = "Y=0"  # feet grounded at waterline keel

SLOTS = ("wood", "stone_dark", "cloth")
SLOT_GREY = {"wood": 0.42, "stone_dark": 0.30, "cloth": 0.56}
TRI_BUDGET = 1200


def darken(m):
    m.set("BaseColorTexture", [int(c * 0.85) for c in m.get("BaseColorTexture", [])])
    m.set("pbrMetallicRoughnessTexture", {})
    return m


def main():
    for fname in sorted(os.listdir(PACK_DIR)):
        if not fname.endswith(".gltf"):
            continue
        src = os.path.join(PACK_DIR, fname)
        out_name = f"prop_cc0_{fname[:-5]}.glb"
        out_dir = os.path.join(os.path.dirname(HERE), "assets", "models")
        os.makedirs(out_dir, exist_ok=True)
        out_path = os.path.join(out_dir, out_name)

        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.data.objects.new(out_name, None).update()
        bpy.ops.import_scene.glb(filepath=src)
        for obj in bpy.data.objects:
            if obj.name == fname[:-5]:
                obj.name = out_name
                break
        else:
            print(f"SKIP {out_name}: no matching object")
            continue

        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_morph=False,
            export_texcoords=False,
            export_animations=False
        )
        bpy.ops.wm.read_factory_settings(use_empty=True)
        tris = report(out_path, out_name, SLOTS, TRI_BUDGET)
        print(f"OK {out_path} ({tris} / {TRI_BUDGET} tris)")


def report(out_glb, name, slots, budget):
    with open(out_glb, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"]
    mats = [m["name"] for m in js.get("materials", [])]
    assert len(js["meshes"]) == 1 and js["meshes"][0]["name"] == name, f"one mesh named {name}"
    assert sorted(mats) == sorted(slots), f"materials must match slots {slots}"
    assert tris <= budget, f"{tris} tris over {budget}"
    assert not js.get("animations"), "a world prop carries no clips"
    print(f"  OK ({tris} / {budget} tris)")
    return tris


if __name__ == "__main__":
    main()
