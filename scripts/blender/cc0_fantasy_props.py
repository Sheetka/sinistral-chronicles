"""
scripts/blender/cc0_fantasy_props.py - T0203 - Elcid props from Quaternius CC0 fantasy_props.
Source: Dev 1 worktree or local copy of `assets/cc0/quaternius/fantasy_props/Exports/glTF`.
For each priority prop: import, join clusters into one mesh, ground at Blender Z=0,
decimate to budget, drop Normal/ORM textures, dark-gothic pass on BaseColor (sRGB),
downscale BaseColor to 256 px, export GLB (JPEG q80), hard-assert 1 mesh / 0 anim /
tris<=budget / size<=400 KB. Then `node scripts/convert-3d-model.js <glb>`. 
"""

import math, os, sys, struct, json

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import bpy
from mathutils import Vector

DEV1_GLTF_DIR = r"C:\Users\patri\sinistral-chronicles\assets\cc0\quaternius\fantasy_props\Exports\glTF"
LOCAL_GLTF_DIR = os.path.join(os.path.dirname(os.path.dirname(HERE)),
                             "assets", "cc0", "quaternius", "fantasy_props", "Exports", "glTF")
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(HERE)), "assets", "models")

PRIORITY = [
    "Stall_Empty", "Stall_Cart_Empty",
    "FarmCrate_Apple", "FarmCrate_Carrot", "Barrel_Apples", "Crate_Wooden",
    "Bag", "Coin_Pile", "Potion_1", "Potion_2", "Potion_4", "SmallBottles_1",
    "Lantern_Wall", "Torch_Metal",
    "Anvil", "Anvil_Log", "WeaponStand", "Whetstone", "Workbench",
    "Crate_Metal", "Bucket_Metal", "Chain_Coil", "Dummy",
    "Cauldron", "Shelf_Small_Bottles", "Book_Stack_1", "Book_Stack_2", "BookStand",
    "CandleStick_Triple", "Scroll_1", "Scroll_2", "Chest_Wood", "Banner_1", "Banner_2",
    "Cage_Small", "Rope_1", "Rope_2",
]

TRI_BUDGET = {
    "Coin_Pile": 300, "Potion_1": 300, "Potion_2": 300, "Potion_4": 300,
    "SmallBottles_1": 300, "Scroll_1": 300, "Scroll_2": 300,
    "Book_Stack_1": 300, "Book_Stack_2": 300, "CandleStick_Triple": 400,
    "Bag": 400, "Cage_Small": 400, "Rope_1": 300, "Rope_2": 300,
}
DEFAULT_TRI_BUDGET = 1200
MAX_GLB_KB = 400


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def count_tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons if len(p.vertices) >= 3)


def decimate_ratio(ob, target_tris):
    tris = count_tris(ob)
    if tris <= target_tris:
        return 1.0
    return target_tris / max(tris, 1)


def apply_decimate(ob, ratio):
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    mod = ob.modifiers.new(name="Decimate", type="DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)


def world_bbox(ob):
    mw = ob.matrix_world
    pts = [mw @ v.co for v in ob.data.vertices]
    xs = [p.x for p in pts]; ys = [p.y for p in pts]; zs = [p.z for p in pts]
    return (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))


def ground_on_z(ob):
    _, _, _, _, min_z, _ = world_bbox(ob)
    if abs(min_z) > 1e-6:
        ob.location.z -= min_z


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def linear_to_srgb(c):
    if c <= 0.0031308:
        return 12.92 * c
    return 1.055 * (c ** (1.0 / 2.4)) - 0.055


def dark_gothic_pass(target_px=256):
    for img in list(bpy.data.images):
        if img.source in ("VIEWER", "GENERATED") or img.size[0] == 0:
            continue
        w, h = img.size
        long_edge = max(w, h)
        if long_edge > target_px:
            f = target_px / float(long_edge)
            img.scale(max(1, int(round(w * f))), max(1, int(round(h * f))))
        w2, h2 = img.size
        px = list(img.pixels)
        for i in range(0, len(px), 4):
            r, g, b, a = px[i], px[i+1], px[i+2], px[i+3]
            rs = linear_to_srgb(r); gs = linear_to_srgb(g); bs = linear_to_srgb(b)
            luma = 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
            s = 0.72
            rs = luma + (rs - luma) * s
            gs = luma + (gs - luma) * s
            bs = luma + (bs - luma) * s
            rs = max(0.0, min(1.0, rs - 0.06))
            gs = max(0.0, min(1.0, gs - 0.06))
            bs = max(0.0, min(1.0, bs - 0.06))
            px[i] = srgb_to_linear(rs)
            px[i+1] = srgb_to_linear(gs)
            px[i+2] = srgb_to_linear(bs)
        img.pixels = px
        print(f"  tex {img.name}: {w}x{h} -> {w2}x{h2} (dark-gothic pass applied)")


def basecolor_image_names():
    """Image names referenced by any Principled BSDF Base Color input (plus emissive)."""
    keep = set()
    for mat in bpy.data.materials:
        if not mat.use_nodes or mat.node_tree is None:
            continue
        tree = mat.node_tree
        for node in tree.nodes:
            if node.type != "BSDF_PRINCIPLED":
                continue
            for inp_name in ("Base Color", "Emissive Color"):
                inp = node.inputs.get(inp_name)
                if inp is None:
                    continue
                for link in inp.links:
                    src = link.from_node
                    if src.type == "TEX_IMAGE" and src.image is not None:
                        keep.add(src.image.name)
    return keep


def cleanup_textures():
    """Drop Normal/ORM/etc: remove their image-texture nodes, then orphan images."""
    keep = basecolor_image_names()
    removed_nodes = 0
    for mat in bpy.data.materials:
        if not mat.use_nodes or mat.node_tree is None:
            continue
        tree = mat.node_tree
        for node in list(tree.nodes):
            if node.type != "TEX_IMAGE":
                continue
            img = node.image
            if img is None or img.name in keep:
                continue
            # unlink all outputs then remove node
            for link in list(node.outputs[0].links) if node.outputs else []:
                tree.links.remove(link)
            tree.nodes.remove(node)
            removed_nodes += 1
    drop_count = 0
    for img in list(bpy.data.images):
        lname = img.name.lower()
        if img.name in keep:
            continue
        if any(k in lname for k in ("normal", "metallic", "roughness", "orm", "metallicroughness", "occlusion")):
            print(f"  dropping texture image: {img.name}")
            bpy.data.images.remove(img)
            drop_count += 1
    print(f"  cleanup_textures: kept={len(keep)} dropped_nodes={removed_nodes} dropped_images={drop_count}")


def join_meshes():
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        return None
    if len(meshes) == 1:
        return meshes[0]
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = "prop"
    return joined


def export_glb(ob, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_image_format="JPEG",
        export_jpeg_quality=80,
        export_texcoords=True,
        export_normals=True,
        export_morph=False,
        export_animations=False,
    )


def report(out_glb, name, budget):
    with open(out_glb, "rb") as fh:
        data = fh.read()
    clen = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20:20 + clen].decode("utf-8"))
    tris = 0
    for mesh in js["meshes"]:
        for prim in mesh["primitives"]:
            tris += js["accessors"][prim["indices"]]["count"]
    meshes = js.get("meshes", [])
    anims = js.get("animations", [])
    size_kb = len(data) / 1024.0
    assert len(meshes) == 1, f"{name}: expected 1 mesh, got {len(meshes)}"
    assert len(anims) == 0, f"{name}: found {len(anims)} animations"
    assert tris <= budget, f"{name}: {tris} tris over budget {budget}"
    assert size_kb <= MAX_GLB_KB, f"{name}: GLB size {size_kb:.1f} KB > {MAX_GLB_KB} KB"
    print(f"  OK {name}: {tris} tris, {size_kb:.1f} KB, meshes={len(meshes)}")
    return tris, size_kb


def process_prop(stem, gltf_dir):
    src = os.path.join(gltf_dir, stem + ".gltf")
    if not os.path.exists(src):
        print(f"SKIP {stem}: source not found at {src}")
        return False
    out_name = "prop_cc0_" + stem + ".glb"
    out_path = os.path.join(OUT_DIR, out_name)
    budget = TRI_BUDGET.get(stem, DEFAULT_TRI_BUDGET)

    print("\n=== Processing %s (budget %d tris) ===" % (stem, budget))
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=src)

    ob = join_meshes()
    if not ob:
        print("SKIP %s: no mesh found" % stem)
        return False

    ground_on_z(ob)

    ratio = decimate_ratio(ob, budget)
    if ratio < 1.0:
        apply_decimate(ob, ratio)
        print("  decimated ratio %.4f -> %d tris" % (ratio, count_tris(ob)))

    delete_non_basecolor_images()
    cleanup_textures()
    dark_gothic_pass(target_px=256)

    export_glb(ob, out_path)
    tris, size_kb = report(out_path, out_name, budget)
    return True


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    raw = sys.argv
    argv = raw[raw.index("--") + 1:] if "--" in raw else raw[1:]
    only = argv[0] if argv and not argv[0].startswith("-") else None

    gltf_dir = LOCAL_GLTF_DIR if os.path.exists(LOCAL_GLTF_DIR) else DEV1_GLTF_DIR
    print("Using GLTF_DIR = %s (exists=%s)" % (gltf_dir, os.path.exists(gltf_dir)))

    items = PRIORITY
    if only:
        items = [p for p in PRIORITY if only.lower() in p.lower()]
        if not items:
            print("No priority prop matches '%s'" % only)
            return

    ok_count = 0
    fails = []
    for stem in items:
        try:
            if process_prop(stem, gltf_dir):
                ok_count += 1
            else:
                fails.append(stem)
        except Exception as e:
            print("FAIL %s: %s" % (stem, e))
            fails.append(stem)
    print("\nDone: %d/%d props exported to %s" % (ok_count, len(items), OUT_DIR))
    if fails:
        print("Failed: %s" % ", ".join(fails))
        raise SystemExit(1)


if __name__ == "__main__":
    main()