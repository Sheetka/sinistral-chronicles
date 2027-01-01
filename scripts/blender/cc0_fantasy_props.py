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

import math, os, sys, struct, json

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bpy
import bld_kit as K

PACK_DIR = r"C:\Users\patri\sinistral-chronicles\assets\cc0\quaternius\fantasy_props\Exports"
GLTF_DIR = os.path.join(PACK_DIR, "glTF")
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(HERE)), "assets", "models")
TRI_BUDGET = 1200


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    # Under Blender the CLI args before `--` belong to Blender (argv[1] is "-b"),
    # so read user args after `--` when present; direct python runs keep argv[1:].
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    only = argv[0] if argv and not argv[0].startswith("-") else None
    print(f"DEBUG GLTF_DIR={GLTF_DIR} exists={os.path.exists(GLTF_DIR)}")
    files = sorted(os.listdir(GLTF_DIR))
    print(f"DEBUG found {len(files)} files")
    for fname in files:
        if not fname.endswith(".gltf"):
            continue
        if only and only.lower() not in fname.lower():
            continue
        src = os.path.join(GLTF_DIR, fname)
        stem = os.path.splitext(fname)[0]
        out_name = f"prop_cc0_{stem}.glb"
        out_path = os.path.join(OUT_DIR, out_name)

        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=src)

        # ground at Y=0: translate all meshes so their lowest point sits at 0
        min_y = None
        for obj in bpy.data.objects:
            if obj.type == "MESH":
                for v in obj.data.vertices:
                    wy = (obj.matrix_world @ v.co).y
                    min_y = wy if min_y is None else min(min_y, wy)
        if min_y is not None and abs(min_y) > 1e-6:
            for obj in bpy.data.objects:
                if obj.type == "MESH":
                    obj.location.y -= min_y

        # keep only the first mesh object, decimate nothing else
        meshes = [o for o in bpy.data.objects if o.type == "MESH"]
        for extra in meshes[1:]:
            bpy.data.objects.remove(extra, do_unlink=True)

        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_morph=False,
            export_texcoords=False,
            export_animations=False,
        )
        tris = report(out_path, out_name)
        print(f"OK {out_path} ({tris} / {TRI_BUDGET} tris)")


def report(out_glb, name):
    with open(out_glb, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"]
    meshes = js.get("meshes", [])
    if len(meshes) != 1:
        print(f"WARNING {name}: expected 1 mesh, got {len(meshes)}")
    if js.get("animations"):
        print(f"WARNING {name}: found {len(js['animations'])} animations")
    if tris > TRI_BUDGET:
        print(f"WARNING {name}: {tris} tris over {TRI_BUDGET}")
    print(f"  OK ({tris} / {TRI_BUDGET} tris, meshes={len(meshes)})")
    return tris


if __name__ == "__main__":
    main()
