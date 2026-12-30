"""scripts/blender/retarget_mixamo.py - T0170 (runtime bake)
Automatic Mixamo retargeting onto the T0175 body_a_rigged.glb CharRig.

Scans assets/animations/mixamo/*.fbx, retargets each preferred source clip
onto the 17-bone CharRig armature inside assets/raw/body_a_rigged.glb and
overwrites the GLB in place with the 13 canonical LINEAR clips (the T0170
twelve + idle_injured from T0175 / F0031).
"""
import os
import bpy
from mathutils import Vector, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
GLB_PATH = os.path.join(ROOT, "assets", "raw", "body_a_rigged.glb")
MIXAMO_DIR = os.path.join(ROOT, "assets", "animations", "mixamo")

FPS = 50
SAMPLE_HZ = 25
SAMPLE_STEP = FPS // SAMPLE_HZ

def _norm_name(name):
    return name.split(":")[-1].strip().casefold()

def _bn(arm, bone_name):
    """Find a data bone by normalized name (strips mixamorig: prefix)."""
    for b in arm.data.bones:
        if _norm_name(b.name) == _norm_name(bone_name):
            return b
    return None

def _bp(arm, bone_name):
    """Find a pose bone by normalized name (strips mixamorig: prefix)."""
    for b in arm.pose.bones:
        if _norm_name(b.name) == _norm_name(bone_name):
            return b
    return None

MAX_DUR = {"dodge": 0.55}

# T0170 root-motion fix (Dev 2 lane): Mixamo bakes centimetre-scale hip .position tracks
# (idle hip y ~76, walk z ~131). Drop any hip track whose component exceeds a sane character height (~0.76 m).
ROOT_POS_LIMIT = 5.0

def hip_root_motion_strip(hip_data):
    """Keep only hip position samples whose components are within a sane height (~0.76 m).
    Drop centimetre-scale root-motion tracks (|v| > 5 units) while keeping rotations."""
    return [(f, loc) for (f, loc) in hip_data if all(abs(v) <= ROOT_POS_LIMIT for v in loc)]

def _is_hip_pos_sane(loc):
    return all(abs(v) <= ROOT_POS_LIMIT for v in loc)

CLIP_SOURCES = {
    "idle": ["idle_a.fbx"],
    "idle_injured": ["idle_injured.fbx"],
    "walk": ["walk.fbx"],
    "battle_idle": ["battle_idle_a.fbx", "battle_idle_b.fbx", "sword_shield_idle.fbx"],
    "attack": ["sword_attack_a.fbx", "sword_attack_b.fbx", "sword_attack_c.fbx"],
    "cast": ["cast_magic_1h_a.fbx", "cast_magic_2h_a.fbx", "cast_magic_2h_b.fbx"],
    "hit": ["hit.fbx"],
    "downed": ["death.fbx", "idle_laying.fbx"],
    "parry": ["defend.fbx"],
    "chop": ["two_handed_attack.fbx", "sword_attack_b.fbx"],
    "mine": ["sword_attack_b.fbx", "sword_attack_c.fbx"],
    "fish": ["fishing_idle.fbx", "fishing_cast.fbx"],
    "dodge": ["dodge.fbx", "dodge_a.fbx", "run_b.fbx"],
}
CLIPS = sorted(CLIP_SOURCES.keys())
LOOP_CLIPS = {"idle", "idle_injured", "walk", "battle_idle", "fish", "chop", "mine", "parry"}

BONE_MAP = [
    (["Hips"], "hip"),
    (["Spine", "Spine1"], "spine"),
    (["Spine2", "Spine1"], "chest"),
    (["Neck"], None),
    (["Head"], "head"),
    (["LeftShoulder"], None),
    (["RightShoulder"], None),
    (["LeftArm"], "upperarm_l"),
    (["RightArm"], "upperarm_r"),
    (["LeftForeArm"], "lowerarm_l"),
    (["RightForeArm"], "lowerarm_r"),
    (["LeftHand"], "hand_l"),
    (["RightHand"], "hand_r"),
    (["LeftUpLeg"], "thigh_l"),
    (["RightUpLeg"], "thigh_r"),
    (["LeftLeg"], "shin_l"),
    (["RightLeg"], "shin_r"),
    (["LeftFoot"], "foot_l"),
    (["RightFoot"], "foot_r"),
    (["LeftToeBase"], None),
    (["RightToeBase"], None),
]

def load_base():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS
    bpy.context.scene.render.fps_base = 1.0
    bpy.ops.import_scene.gltf(filepath=GLB_PATH)
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    assert arm.data.name == "CharRig", "expected CharRig armature"
    mesh = next(o for o in bpy.data.objects if o.type == "MESH")
    assert mesh.name == "body_a", "expected body_a mesh"
    for pb in arm.pose.bones.values():
        pb.rotation_mode = "QUATERNION"
    return arm, mesh

def target_src_map():
    m = {}
    for cands, tgt in BONE_MAP:
        if tgt is None:
            continue
        for c in cands:
            m[tgt] = c
            break
    return m

def src_dir(arm, bone_name):
    """Unit +Y direction of bone's local matrix at rest."""
    b = _bn(arm, bone_name)
    if b is None:
        return None
    m = b.matrix_local
    col = m.col[2] if hasattr(m, "col") else m[:, 2]
    v = Vector(col) if col else Vector((0, 0, 0))
    if v.length < 1e-6:
        return None
    return v.normalized()

def bone_rest_world_rot(arm, bone_name):
    b = _bn(arm, bone_name)
    if b is None:
        return Quaternion((1, 0, 0, 0))
    m = arm.matrix_world @ b.matrix_local
    return m.decompose()[1]

def bone_rest_world_loc(arm, bone_name):
    b = _bn(arm, bone_name)
    if b is None:
        return Vector((0, 0, 0))
    m = arm.matrix_world @ b.matrix_local
    return m.decompose()[0]

def pose_rot_at(arm, bone_name, frame):
    """World rotation of pose bone at frame (evaluated).

    B0018: pb.matrix is armature-local; compose arm.matrix_world so the pose
    sample lives in the same world space as bone_rest_world_rot()."""
    bpy.context.scene.frame_set(frame)
    dg = bpy.context.evaluated_depsgraph_get()
    ev = arm.evaluated_get(dg)
    pb = _bp(ev, bone_name)
    if pb is None:
        return None
    m = arm.matrix_world @ pb.matrix
    return m.decompose()[1]

def pose_loc_at(arm, bone_name, frame):
    bpy.context.scene.frame_set(frame)
    dg = bpy.context.evaluated_depsgraph_get()
    ev = arm.evaluated_get(dg)
    pb = _bp(ev, bone_name)
    if pb is None:
        return None
    m = arm.matrix_world @ pb.matrix
    return m.decompose()[0]

def sample_source_clip(src_arm, src_bone, fs, fe, max_dur=None):
    """Return list of (frame, q_rel, loc_delta) for source bone over [fs, fe].
    q_rel = q_anim_world * q_src_rest^-1; loc_delta = anim_loc - rest_loc."""
    if max_dur:
        fe = min(fe, int(fs + max_dur * FPS))
    frames = list(range(fs, fe + 1, SAMPLE_STEP))
    if frames[-1] != fe:
        frames.append(fe)
    q_src_rest = bone_rest_world_rot(src_arm, src_bone)
    loc_src_rest = bone_rest_world_loc(src_arm, src_bone)
    out = []
    for f in frames:
        q_anim = pose_rot_at(src_arm, src_bone, f)
        if q_anim is None:
            continue
        q_rel = q_anim @ q_src_rest.inverted()
        loc_anim = pose_loc_at(src_arm, src_bone, f)
        loc_delta = Vector(loc_anim) - Vector(loc_src_rest) if loc_anim is not None else Vector((0, 0, 0))
        out.append((f, q_rel, loc_delta))
    return out


# ----------------------------------------------------------------------
# Baking helpers
# ----------------------------------------------------------------------

def set_linear(act):
    try:
        for strip in act.layers[0].strips:
            for slot in act.slots:
                for fc in strip.channelbag(slot).fcurves:
                    for kp in fc.keyframe_points:
                        kp.interpolation = "LINEAR"
    except Exception:
        for fc in act.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"

def bake_clip(arm, clip_name, target_data, hip_data=None):
    act = bpy.data.actions.new(clip_name)
    act.use_fake_user = True
    arm.animation_data_create()
    arm.animation_data.action = act
    for tgt_bone, keys in target_data.items():
        pb = arm.pose.bones.get(tgt_bone)
        if pb is None:
            continue
        for f, q in keys:
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=f)
    if hip_data:
        # Strip centimetre-scale hip root-motion positions (|v| > 5 units)
        hip_data = hip_root_motion_strip(hip_data)
        pb = arm.pose.bones.get("hip")
        if pb:
            for f, loc in hip_data:
                pb.location = loc
                pb.keyframe_insert("location", frame=f)
    set_linear(act)
    arm.animation_data.action = None

# ----------------------------------------------------------------------
# Main
# ----------------------------------------------------------------------

def main():
    print("=== T0170 retarget started ===")
    arm, mesh = load_base()
    # T0170 fix: clear pre-existing imported actions so the fresh bake gets clean
    # names (no .001 duplicates) and only the 13 canonical clips are exported.
    if arm.animation_data:
        arm.animation_data.action = None
    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)
    src_map = target_src_map()
    target_bones = list(src_map.keys())

    target_q_rest = {}
    target_dir = {}
    for b in target_bones:
        target_q_rest[b] = bone_rest_world_rot(arm, b)
        target_dir[b] = src_dir(arm, b)

    for clip_name in CLIPS:
        cands = CLIP_SOURCES.get(clip_name, [])
        if not cands:
            continue
        src_file = cands[0]
        fpath = os.path.join(MIXAMO_DIR, src_file)
        if not os.path.exists(fpath):
            print(f"SKIP {clip_name}: {src_file} not found")
            continue

        before = set(bpy.data.objects)
        bpy.ops.import_scene.fbx(filepath=fpath, automatic_bone_orientation=True)
        src_arms = [o for o in bpy.data.objects if o.type == "ARMATURE" and o not in before]
        if not src_arms:
            print(f"SKIP {clip_name}: no source armature")
            for o in list(bpy.data.objects):
                if o not in before:
                    bpy.data.objects.remove(o, do_unlink=True)
            continue
        src_arm = src_arms[0]
        if not (src_arm.animation_data and src_arm.animation_data.action):
            print(f"SKIP {clip_name}: no action")
            for o in list(bpy.data.objects):
                if o not in before:
                    bpy.data.objects.remove(o, do_unlink=True)
            continue
        sact = src_arm.animation_data.action
        fs, fe = int(sact.frame_range[0]), int(sact.frame_range[1])
        max_dur = MAX_DUR.get(clip_name)
        if max_dur:
            fe = min(fe, int(fs + max_dur * FPS))

        print(f"  {clip_name}: {src_file}, frames {fs}-{fe}")

        target_data = {b: [] for b in target_bones}
        hip_data = []

        for tgt_bone, src_bone in src_map.items():
            d_src = src_dir(src_arm, src_bone)
            d_tgt = target_dir.get(tgt_bone)
            if d_src is None or d_tgt is None:
                C = Quaternion((1, 0, 0, 0))
            else:
                C = d_src.rotation_difference(d_tgt)
            q_tgt_rest = target_q_rest[tgt_bone]
            q_tgt_rest_inv = q_tgt_rest.inverted()
            src_samples = sample_source_clip(src_arm, src_bone, fs, fe, max_dur)
            for f, q_rel, loc_delta in src_samples:
                # B0018: q_rel is a world-space delta (src anim relative to src
                # rest). Conjugate it into the target bone-direction frame,
                # then convert the world delta to the target bone-local rest
                # frame with the trailing @ q_tgt_rest (was missing, which baked
                # ~180 degree flips into every clip).
                q_target = q_tgt_rest_inv @ (C @ q_rel @ C.inverted()) @ q_tgt_rest
                target_data[tgt_bone].append((f, q_target))
            if tgt_bone == "hip":
                hip_src_rest_loc = bone_rest_world_loc(src_arm, src_bone)
                hip_tgt_rest_loc = bone_rest_world_loc(arm, tgt_bone)
                scale = hip_tgt_rest_loc.length / hip_src_rest_loc.length if hip_src_rest_loc.length > 1e-6 else 1.0
                for f, q_rel, loc_delta in src_samples:
                    loc_tgt = Vector(hip_tgt_rest_loc) + Vector(loc_delta) * scale
                    if _is_hip_pos_sane(loc_tgt):
                        hip_data.append((f, loc_tgt))

        if clip_name in LOOP_CLIPS:
            for b in target_bones:
                if target_data[b]:
                    first_q = target_data[b][0][1]
                    target_data[b][-1] = (target_data[b][-1][0], first_q)
            if hip_data:
                first_loc = hip_data[0][1]
                hip_data[-1] = (hip_data[-1][0], first_loc)

        bake_clip(arm, clip_name, target_data, hip_data)
        print(f"  baked {clip_name}: {len(target_data['hip'])} keys on hip")

        for o in list(bpy.data.objects):
            if o not in before:
                bpy.data.objects.remove(o, do_unlink=True)

    print("Exporting GLB...")
    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        export_animation_mode="ACTIONS",
        export_force_sampling=False,
        export_optimize_animation_size=False,
        export_nla_strips=False,
        export_anim_slide_to_zero=True,
        export_morph=False,
        export_texcoords=False,
        export_extras=True,
    )
    print(f"Exported -> {GLB_PATH}")
    print("=== Validation ===")
    print(f"Armature: {arm.data.name}, bones: {len(arm.data.bones)}")
    print(f"Clips: {len(CLIPS)}")

if __name__ == "__main__":
    main()
