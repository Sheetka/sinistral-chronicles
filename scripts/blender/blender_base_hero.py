r"""
scripts/blender/blender_base_hero.py — T0169
Headless Blender script to generate heroic base character meshes using MPFB2.

Run:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts/blender/blender_base_hero.py

Outputs:
  assets/raw/base_hero_male.glb
  assets/raw/base_hero_female.glb
  assets/previews/base_hero_male.png
  assets/previews/base_hero_female.png
"""
import os
import sys
import bpy

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW_DIR = os.path.join(ROOT, "assets", "raw")
PREVIEW_DIR = os.path.join(ROOT, "assets", "previews")

os.makedirs(RAW_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)

MACRO_MALE = {
    "gender": 1.0,
    "age": 0.4,
    "muscle": 0.72,
    "weight": 0.42,
    "proportions": 0.80,
    "height": 0.70,
    "cupsize": 0.0,
    "firmness": 0.5,
    "race": {"asian": 0.0, "caucasian": 1.0, "african": 0.0},
}

MACRO_FEMALE = {
    "gender": 0.0,
    "age": 0.38,
    "muscle": 0.58,
    "weight": 0.38,
    "proportions": 0.82,
    "height": 0.58,
    "cupsize": 0.4,
    "firmness": 0.55,
    "race": {"asian": 0.0, "caucasian": 1.0, "african": 0.0},
}

# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
def _clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def _enable_mpfb():
    # The extension blender_org.mpfb is auto-loaded at Blender 5.3.1 startup;
    # just verify the module is available.  We do not need to re-enable it.
    try:
        from bl_ext.blender_org.mpfb.services.humanservice import HumanService as _hs
        from bl_ext.blender_org.mpfb.services.targetservice import TargetService as _ts
        from bl_ext.blender_org.mpfb.services.objectservice import ObjectService as _os
        print("T0169: MPFB loaded from 'bl_ext.blender_org.mpfb' services")
    except ImportError:
        try:
            from bl_ext.user_default.mpfb.services.humanservice import HumanService as _hs
            from bl_ext.user_default.mpfb.services.targetservice import TargetService as _ts
            from bl_ext.user_default.mpfb.services.objectservice import ObjectService as _os
            print("T0169: MPFB loaded from 'bl_ext.user_default.mpfb' services")
        except ImportError:
            print("T0169: WARNING — MPFB services not importable via bl_ext paths")

def _import_mpfb_services():
    # Try blender_org first (our actual install path), then user_default fallback.
    try:
        from bl_ext.blender_org.mpfb.services.humanservice import HumanService
        from bl_ext.blender_org.mpfb.services.targetservice import TargetService
        from bl_ext.blender_org.mpfb.services.objectservice import ObjectService
        return HumanService, TargetService, ObjectService
    except ImportError:
        pass
    try:
        from bl_ext.user_default.mpfb.services.humanservice import HumanService
        from bl_ext.user_default.mpfb.services.targetservice import TargetService
        from bl_ext.user_default.mpfb.services.objectservice import ObjectService
        return HumanService, TargetService, ObjectService
    except ImportError:
        pass
    # Last-resort plain import (should not happen if extension is loaded)
    from mpfb.services.humanservice import HumanService
    from mpfb.services.targetservice import TargetService
    from mpfb.services.objectservice import ObjectService
    return HumanService, TargetService, ObjectService

def _apply_macro(basemesh, macro_dict, TargetService):
    for key, value in macro_dict.items():
        if key == "race":
            for race_key, race_val in value.items():
                TargetService.set_target_value(basemesh, race_key, race_val)
        else:
            TargetService.set_target_value(basemesh, key, value)
    TargetService.reapply_macro_details(basemesh)

def _set_skin_material(name_suffix):
    mat = bpy.data.materials.new(name="SkinMat_" + name_suffix)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (0.82, 0.68, 0.58, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.6
    return mat

def _create_briefs_mesh(basemesh, name_suffix):
    """Duplicate pelvis/hip region faces, solidify, dark material -> new mesh."""
    vg_names = ['pelvis', 'gluteus.L', 'gluteus.R', 'hip.L', 'hip.R']
    group_indices = set()
    for vg in basemesh.vertex_groups:
        if vg.name in vg_names:
            group_indices.add(vg.index)

    if not group_indices:
        print("T0169: WARNING - no briefs vertex groups found")
        return None

    import bmesh
    import mathutils
    bm = bmesh.new()
    bm.from_mesh(basemesh.data)
    bm.verts.ensure_lookup_table()

    # Height band filter: briefs sit in the lower torso / upper thigh band
    zs = [v.co.z for v in bm.verts]
    zmin, zmax = min(zs), max(zs)
    height = zmax - zmin
    zlo = zmin + height * 0.40   # just below the crotch
    zhi = zmin + height * 0.60   # up to the waist/hip

    region_verts = set()
    for v in bm.verts:
        if not (zlo <= v.co.z <= zhi):
            continue
        for gi in group_indices:
            try:
                if basemesh.vertex_groups[gi].weight(v.index) > 0.0:
                    region_verts.add(v.index)
                    break
            except Exception:
                pass
    
    if not region_verts:
        bm.free()
        return None
    
    region_faces = [f for f in bm.faces if all(v.index in region_verts for v in f.verts)]
    if not region_faces:
        bm.free()
        return None
    
    briefs_mesh = bpy.data.meshes.new("briefs_" + name_suffix)
    briefs_obj = bpy.data.objects.new("briefs_" + name_suffix, briefs_mesh)
    bpy.context.collection.objects.link(briefs_obj)
    
    bm2 = bmesh.new()
    vert_map = {}
    for f in region_faces:
        new_verts = []
        for v in f.verts:
            if v.index not in vert_map:
                nv = bm2.verts.new(v.co)
                vert_map[v.index] = nv
            new_verts.append(vert_map[v.index])
        try:
            bm2.faces.new(new_verts)
        except ValueError:
            pass
    bm2.to_mesh(briefs_mesh)
    bm2.free()
    bm.free()
    
    # Solidify outward
    solidify = briefs_obj.modifiers.new(name="BriefsThickness", type='SOLIDIFY')
    solidify.thickness = 0.008
    solidify.offset = 1.0
    solidify.use_even_offset = True
    solidify.use_quality_normals = True
    bpy.context.view_layer.objects.active = briefs_obj
    briefs_obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=solidify.name)
    
    # Dark material
    mat = bpy.data.materials.new(name="BriefsMat_" + name_suffix)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (0.03, 0.03, 0.03, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.85
    briefs_mesh.materials.append(mat)
    return briefs_obj
def _bake_apose(basemesh, HumanService):
    """Add game_engine rig, rotate upper arms ~45 deg down (A-pose), bake pose, remove rig."""
    armature = HumanService.add_builtin_rig(basemesh, "game_engine", import_weights=True)
    if armature is None:
        print("T0169: WARNING - game_engine rig not found; mesh stays T-pose")
        return

    # Pose the arms down — MPFB game_engine rig uses MakeHuman-style names: upperarm01.L, upperarm02.L, etc.
    bpy.context.view_layer.objects.active = armature
    armature.select_set(True)
    bpy.ops.object.mode_set(mode='POSE')
    bpy.ops.pose.select_all(action='DESELECT')

    rotated = False
    for bone in armature.pose.bones:
        name_lower = bone.name.lower()
        if ("upperarm" in name_lower or "upper_arm" in name_lower) and (name_lower.endswith(".l") or name_lower.endswith(".r")):
            bone.rotation_mode = 'XYZ'
            # Rotate arm down around local Y (swings from T-pose horizontal toward body)
            # Positive Y rotates the forearm/hand downward in MakeHuman rest pose
            bone.rotation_euler = (0.0, 0.785, 0.0)
            rotated = True
        elif name_lower.startswith("arm_upper") and (name_lower.endswith(".l") or name_lower.endswith(".r")):
            bone.rotation_mode = 'XYZ'
            bone.rotation_euler = (0.0, 0.785, 0.0)
            rotated = True

    bpy.ops.object.mode_set(mode='OBJECT')

    # Bake the pose into the mesh: apply the armature modifier on the basemesh
    if rotated:
        bpy.context.view_layer.objects.active = basemesh
        basemesh.select_set(True)
        for mod in list(basemesh.modifiers):
            if mod.type == 'ARMATURE':
                try:
                    bpy.ops.object.modifier_apply(modifier=mod.name)
                    print("T0169: A-pose baked into mesh")
                except Exception as e:
                    print(f"T0169: WARNING - could not apply armature modifier: {e}")

    # Remove the armature object (static mesh, no skeleton)
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'ARMATURE':
            bpy.data.objects.remove(obj, do_unlink=True)

    # Origin at feet: cursor to world origin, set origin, drop to z=0
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    bpy.context.view_layer.objects.active = basemesh
    basemesh.select_set(True)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR", center='MEDIAN')
    basemesh.location.z = 0.0
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def _export_glb(objs, out_path):
    """Export selected meshes as a single GLB (use_selection)."""
    for o in list(bpy.context.scene.objects):
        try:
            o.select_set(o in objs)
        except Exception:
            pass
    bpy.context.view_layer.objects.active = objs[0] if objs else None
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )
    print(f"T0169: Exported {out_path}")



def _setup_preview(camera_target, output_path):
    """Render 512x512 PNG preview scene with key/fill/rim lights."""
    for obj in list(bpy.data.objects):
        if obj.type in ('CAMERA', 'LIGHT'):
            bpy.data.objects.remove(obj, do_unlink=True)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.data.type = 'PERSP'
    cam.data.lens = 35
    bpy.context.scene.camera = cam

    # Frame the target using its world-space bounding box
    from mathutils import Vector
    bbox = [camera_target.matrix_world @ Vector(c) for c in camera_target.bound_box]
    bb_min = Vector((min(v.x for v in bbox), min(v.y for v in bbox), min(v.z for v in bbox)))
    bb_max = Vector((max(v.x for v in bbox), max(v.y for v in bbox), max(v.z for v in bbox)))
    center = (bb_min + bb_max) * 0.5
    size = max(bb_max.x - bb_min.x, bb_max.y - bb_min.y, bb_max.z - bb_min.z)
    cam.location = center + Vector((size * 0.85, -size * 1.9, size * 0.25))
    direction = center - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

    light_data = bpy.data.lights.new("KeyLight", 'SUN')
    light = bpy.data.objects.new("KeyLight", light_data)
    bpy.context.collection.objects.link(light)
    light.rotation_euler = (0.785, 0.0, -0.785)
    light.data.energy = 3.0

    fill_data = bpy.data.lights.new("FillLight", 'AREA')
    fill = bpy.data.objects.new("FillLight", fill_data)
    bpy.context.collection.objects.link(fill)
    fill.location = (-1.0, 1.0, 1.5)
    fill.rotation_euler = (1.2, 0.0, -2.3)
    fill.data.energy = 5.0

    rim_data = bpy.data.lights.new("RimLight", 'AREA')
    rim = bpy.data.objects.new("RimLight", rim_data)
    bpy.context.collection.objects.link(rim)
    rim.location = (0.0, 2.0, 1.0)
    rim.rotation_euler = (1.5, 0.0, 3.14)
    rim.data.energy = 2.0

    # Choose EEVEE render engine; fall back to EEVEE or Workbench if BLENDER_EEVEE_NEXT unavailable
    try:
        bpy.context.scene.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError:
        try:
            bpy.context.scene.render.engine = 'BLENDER_EEVEE'
        except TypeError:
            bpy.context.scene.render.engine = 'BLENDER_WORKBENCH'
    bpy.context.scene.render.resolution_x = 512
    bpy.context.scene.render.resolution_y = 512
    bpy.context.scene.render.film_transparent = True
    bpy.context.scene.render.image_settings.file_format = 'PNG'
    bpy.context.scene.render.image_settings.color_mode = 'RGBA'
    bpy.context.scene.render.filepath = output_path
    bpy.context.scene.eevee.taa_render_samples = 64

    bpy.context.view_layer.objects.active = camera_target
    camera_target.select_set(True)

    bpy.ops.render.render(write_still=True)
    print(f"T0169: Preview rendered to {output_path}")


def _generate_body(sex, macro_dict, HumanService, TargetService, ObjectService):
    """Generate one body: static baked A-pose mesh + dark briefs mesh."""
    print(f"\n=== T0169: Generating {sex} ===")
    _clear_scene()
    
    basemesh = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=True,
        extra_vertex_groups=True,
        feet_on_ground=True,
        scale=0.1,
        macro_detail_dict=macro_dict,
    )
    basemesh.name = "base_hero_" + sex
    basemesh.data.name = "base_hero_" + sex
    
    skin_mat = _set_skin_material(sex)
    if basemesh.data.materials:
        basemesh.data.materials[0] = skin_mat
    else:
        basemesh.data.materials.append(skin_mat)
    
    _bake_apose(basemesh, HumanService)
    
    briefs_obj = _create_briefs_mesh(basemesh, sex)
    
    bpy.context.view_layer.objects.active = basemesh
    basemesh.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    
    if briefs_obj:
        bpy.context.view_layer.objects.active = briefs_obj
        briefs_obj.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    
    out_path = os.path.join(RAW_DIR, "base_hero_" + sex + ".glb")
    export_objs = [basemesh]
    if briefs_obj:
        export_objs.append(briefs_obj)
    _export_glb(export_objs, out_path)
    
    preview_path = os.path.join(PREVIEW_DIR, "base_hero_" + sex + ".png")
    _setup_preview(basemesh, preview_path)
    
    return out_path


def main():
    print("=== T0169: MPFB Heroic Base Mesh Generation ===")
    _enable_mpfb()
    try:
        HumanService, TargetService, ObjectService = _import_mpfb_services()
        print("T0169: MPFB services imported successfully")
    except Exception as e:
        print(f"T0169: FATAL — import MPFB services: {e}")
        sys.exit(1)
    
    male_path = _generate_body('male', MACRO_MALE, HumanService, TargetService, ObjectService)
    female_path = _generate_body('female', MACRO_FEMALE, HumanService, TargetService, ObjectService)
    
    print("\n=== T0169: Complete ===")
    print("  Male:   " + male_path)
    print("  Female: " + female_path)
    print("  Previews in " + PREVIEW_DIR)


if __name__ == "__main__":
    main()
