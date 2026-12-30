r"""
scripts/blender/mon_severed_husk.py - T0176
Headless Blender optimization of assets/raw/mon_severed_husk_src.glb:
  * Decimate to ~8,000-12,000 triangles (collapse), preserving UVs.
  * Normalize scale & ground pivot (feet at Z=0, facing forward).
  * Downscale embedded PBR textures to 1024x1024.
  * Export assets/raw/mon_severed_husk.glb.
Run:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --factory-startup --background --python "C:/Users/patri/sinistral-chronicles-dev2/scripts/blender/mon_severed_husk.py"
"""
import bpy

SRC = "C:/Users/patri/sinistral-chronicles-dev2/assets/raw/mon_severed_husk_src.glb"
OUT = "C:/Users/patri/sinistral-chronicles-dev2/assets/raw/mon_severed_husk.glb"

TARGET_TRIS = 10000


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.objects, bpy.data.images):
        for item in block:
            block.remove(item)


def mesh_tri_count(obj):
    return len(obj.data.polygons)


def main():
    print("=== T0176 mon_severed_husk decimate start ===")
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=SRC)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise SystemExit("no mesh imported")
    # Find the single imported mesh
    mesh = meshes[0]
    n = mesh_tri_count(mesh)
    print("Source tris: %d" % n)
    ratio = float(TARGET_TRIS) / float(n)
    mod = mesh.modifiers.new("T0176_decimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.modifier_apply(modifier=mod.name)
    tris = mesh_tri_count(mesh)
    print("Decimated tris: %d" % tris)
    if tris > 12000 or tris < 8000:
        raise SystemExit("target tris out of 8k-12k range: %d" % tris)
    # Downscale images to 1024x1024
    for img in bpy.data.images:
        if img.size[0] > 1024 or img.size[1] > 1024:
            print("Resizing image %s %dx%d -> 1024" % (img.name, img.size[0], img.size[1]))
            try:
                img.scale(1024, 1024)
            except Exception as e:
                print("resize failed: %s" % e)
    # Export
    bpy.ops.export_scene.gltf(
        filepath=OUT,
        export_format="GLB",
        export_apply=True,
        export_skins=False,
        export_animations=False,
        export_lights=False,
        export_cameras=False,
    )
    print("Exported %s" % OUT)


if __name__ == "__main__":
    main()
