"""
scripts/blender/mon_severed_husk.py - T0176
Headless Blender optimization of assets/raw/mon_severed_husk_src.glb (TRELLIS.2 PBR
Severed Husk, 699,786 tris, 4096px PBR atlas):
  * Decimate (collapse) to ~10,000 triangles, UVs + PBR material kept.
  * Downscale the embedded PBR textures to 1024x1024 (packed PNG -> ffmpeg -> re-embed;
    img.scale() hangs a --background run and pixels round-trips through colour space).
  * Normalize scale + ground pivot: height 1.45 u (SIZE.monster 1.4 class, mon_carrion),
    feet at Blender Z=0, centred on X/Y.
  * Export assets/raw/mon_severed_husk.glb.
Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --factory-startup --background --python "C:/Users/patri/sinistral-chronicles-dev2/scripts/blender/mon_severed_husk.py"
Then:
  node scripts/convert-3d-model.js assets/raw/mon_severed_husk.glb
  node scripts/convert-3d-model.js --check assets/raw/mon_severed_husk.glb
"""
import os
import shutil
import subprocess

import bpy
from mathutils import Matrix, Vector

ROOT = "C:/Users/patri/sinistral-chronicles-dev2"
SRC = ROOT + "/assets/raw/mon_severed_husk_src.glb"
OUT = ROOT + "/assets/raw/mon_severed_husk.glb"
TMP = ROOT + "/.tmp.drive-t0176"

TARGET_TRIS = 10000
TRIS_MIN = 8000
TRIS_MAX = 12000
TARGET_HEIGHT = 1.45
TEX_MAX = 1024


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.objects, bpy.data.images):
        for item in list(block):
            block.remove(item)


def find_ffmpeg():
    exe = shutil.which("ffmpeg")
    if not exe:
        raise SystemExit("ffmpeg not found on PATH")
    return exe


def downscale_images(max_size):
    """Packed PNG -> temp file -> ffmpeg lanczos scale -> reload + repack."""
    if os.path.isdir(TMP):
        shutil.rmtree(TMP)
    os.makedirs(TMP, exist_ok=True)
    ffmpeg = find_ffmpeg()
    changed = []
    for img in list(bpy.data.images):
        w, h = img.size[0], img.size[1]
        if w <= max_size and h <= max_size:
            print("  keep %s %dx%d" % (img.name, w, h))
            continue
        src_png = os.path.join(TMP, img.name.replace("/", "_") + "_src.png")
        dst_png = os.path.join(TMP, img.name.replace("/", "_") + "_%d.png" % max_size)
        if img.packed_file is not None:
            with open(src_png, "wb") as fh:
                fh.write(img.packed_file.data)
        else:
            src_png = bpy.path.abspath(img.filepath)
        scale = "scale=%d:%d:flags=lanczos" % (max_size, max_size)
        res = subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", src_png, "-vf", scale, dst_png],
                             capture_output=True, text=True)
        if res.returncode != 0:
            raise SystemExit("ffmpeg failed on %s: %s" % (img.name, res.stderr))
        old_name = img.name
        old_cs = img.colorspace_settings.name
        new_img = bpy.data.images.load(dst_png)
        new_img.colorspace_settings.name = old_cs
        new_img.name = old_name + "_1024"
        for mat in bpy.data.materials:
            if mat.use_nodes and mat.node_tree:
                for node in mat.node_tree.nodes:
                    if getattr(node, "image", None) is img:
                        node.image = new_img
        bpy.data.images.remove(img)
        new_img.pack()
        changed.append((old_name, w, h, max_size))
        print("  resized %s %dx%d -> %dx%d (%s)" % (old_name, w, h, max_size, max_size, old_cs))
    return changed


def normalize(mesh, height):
    """Uniform-scale to `height`, feet at Z=0, centred on X/Y, transforms baked."""
    mw = mesh.matrix_world.copy()
    mesh.data.transform(mw)
    mesh.parent = None
    mesh.matrix_world = Matrix.Identity(4)
    vs = [v.co for v in mesh.data.vertices]
    minx = min(v.x for v in vs)
    maxx = max(v.x for v in vs)
    miny = min(v.y for v in vs)
    maxy = max(v.y for v in vs)
    minz = min(v.z for v in vs)
    maxz = max(v.z for v in vs)
    s = height / (maxz - minz)
    cx = (minx + maxx) * 0.5
    cy = (miny + maxy) * 0.5
    mesh.data.transform(Matrix.Translation((-cx * s, -cy * s, -minz * s)) @ Matrix.Scale(s, 4))
    mesh.data.update()
    return (maxx - minx) * s, (maxy - miny) * s, (maxz - minz) * s, s


def main():
    print("=== T0176 mon_severed_husk decimate start ===")
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=SRC)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise SystemExit("no mesh imported")
    mesh = meshes[0]
    n = len(mesh.data.polygons)
    print("Source tris: %d" % n)
    mod = mesh.modifiers.new("T0176_decimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = float(TARGET_TRIS) / float(n)
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = mesh
    mesh.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    tris = len(mesh.data.polygons)
    print("Decimated tris: %d" % tris)
    if tris > TRIS_MAX or tris < TRIS_MIN:
        raise SystemExit("target tris out of 8k-12k range: %d" % tris)
    sx, sy, sz, scale = normalize(mesh, TARGET_HEIGHT)
    print("Normalized: %.3f x %.3f x %.3f u (scale %.3f), feet at Z=0" % (sx, sy, sz, scale))
    downscale_images(TEX_MAX)
    bpy.ops.export_scene.gltf(
        filepath=OUT,
        export_format="GLB",
        export_apply=True,
        export_skins=False,
        export_animations=False,
        export_lights=False,
        export_cameras=False,
        export_tangents=True,
    )
    print("Exported %s (%d tris)" % (OUT, tris))
    shutil.rmtree(TMP, ignore_errors=True)


if __name__ == "__main__":
    main()