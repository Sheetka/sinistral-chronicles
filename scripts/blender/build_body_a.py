import bpy,os,sys
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MALE=ROOT+r"\assets\cc0\quaternius\base_characters\Exports\Godot - UE\Male.glb"
UAL1=ROOT+r"\assets\cc0\quaternius\animations\Universal Animation Library[Standard]\Unreal-Godot\UAL1_Standard.glb"
UAL2=ROOT+r"\assets\cc0\quaternius\animations_ual2\Universal Animation Library 2[Standard]\Unreal-Godot\UAL2_Standard.glb"
OUT_GLB=ROOT+r"\assets\models\body_a.glb"
PREVIEW_PNG=ROOT+r"\assets\previews\body_a.png"
print("=== T0185/T0193 Phase: Build body_a (walk + jog) ===")
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
def clean():
 for o in list(s.objects):
  if o.type!="MESH":bpy.data.objects.remove(o,do_unlink=True)
clean()
bpy.ops.import_scene.gltf(filepath=MALE)
arm=[o for o in s.objects if o.type=="ARMATURE"][0]
print("Male armature:",arm.name)
male_obj_names=set(o.name for o in s.objects)
# Import animations
bpy.ops.import_scene.gltf(filepath=UAL1)
bpy.ops.import_scene.gltf(filepath=UAL2)
# Collect all actions by name
acts={act.name:act for act in bpy.data.actions}
print("Actions found:",list(acts.keys()))
for o,n in[("MI_Human_Male","skin"),("MI_Hair_1","hair"),("MI_Eyes","skin")]:
 if o in bpy.data.materials:bpy.data.materials[o].name=n;print("Mat:",o,"->",n)
def sock(n,b):
 o=bpy.data.objects.get(n)
 if o is None:o=bpy.data.objects.new(n,None);s.collection.objects.link(o)
 o.empty_display_type='PLAIN_AXES';o.empty_display_size=0.05;o.location=(0,0,0);o.rotation_euler=(0,0,0);o.scale=(1,1,1);o.parent=arm;o.parent_type='BONE';o.parent_bone=b;print("Socket:",n,"->",b);return o
def ren(src,tgt):
 if src in acts:ac=acts[src];ac.name=tgt;acts[tgt]=ac;print(f"{src}->{tgt}");return ac
 else:print(f"WARN: {src} not found");return None
ren("Idle_Rail_Loop","idle");ren("Walk_Loop","walk");ren("Jog_Fwd_Loop","jog");ren("Sword_Idle","battle_idle")
ren("Sword_Attack","attack");ren("Spell_Simple_Shoot","cast");ren("Hit_Chest","hit")
ren("Death01","downed");ren("Punch_Cross","chop");ren("Punch_Jab","mine");ren("Interact","fish")
ren("TreeChopping_Loop","chop");ren("Sword_Block","parry")
ren("Farm_Harvest","skill_forage");ren("Idle_Lantern_Loop","idle_lantern")
ren("Idle_FoldArms_Loop","idle_fold_arms");ren("Idle_Talking_Loop","idle_talking")
# Delete non-Male objects (Mannequin etc.)
for o in list(s.objects):
    if o.name not in male_obj_names:
        bpy.data.objects.remove(o, do_unlink=True)
# Create sockets after cleanup so they aren't deleted
sock("hand_r","hand_r");sock("hand_l","hand_l");sock("head","Head")
def strip(n):
 act=acts.get(n)
 if not act:return
 for fc in getattr(act,"fcurves",[]):
  dp=fc.data_path
  if 'pose.bones["pelvis"].location'in dp or'pose.bones["root"].location'in dp:
   mx=max((abs(kp.co[1])for kp in fc.keyframe_points),default=0)
   if mx>5:print(f"Strip {n} {dp} max|y|={mx}");act.fcurves.remove(fc)
for n in["idle","walk","jog","battle_idle","attack","cast","hit","downed","chop","mine","fish","parry","skill_forage","idle_lantern","idle_fold_arms","idle_talking"]:strip(n)
try:
 my=float('inf')
 for o in s.objects:
  if o.type=="MESH":
   ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=ev.to_mesh()
   for v in m.vertices:
    cy=o.matrix_world@v.co
    if cy.y<my:my=cy.y
   ev.to_mesh_clear()
 # grounding skipped: imported rig already stands at Z 0; a move here would shift the exported mesh off its anchor
except Exception as e:print("Ground err:",e)
ad=arm.animation_data
if ad is None:ad=arm.animation_data_create()
tr={}
for t in["idle","walk","jog","battle_idle","attack","cast","hit","downed","chop","mine","fish","parry","skill_forage","idle_lantern","idle_fold_arms","idle_talking"]:
 ac=acts.get(t)
 if ac:
  trk=ad.nla_tracks.new();trk.name=t;tr[t]=trk
  st=trk.strips.new(t,1,ac)
  if ac.slots:
    st.action_slot=ac.slots[0]
  print(f"NLA {t}")
# Clear animation_data from all non-arm objects so only NLA strips export
for o in s.objects:
 if o != arm:
  if o.animation_data:o.animation_data_clear()
# Purge non-target actions so only the 14 target clips export
keep=set(["idle","walk","jog","battle_idle","attack","cast","hit","downed","chop","mine","fish","parry","skill_forage","idle_lantern","idle_fold_arms","idle_talking"])
for ac in list(bpy.data.actions):
 if ac.name not in keep:
  bpy.data.actions.remove(ac)
print("Actions kept:",sorted([ac.name for ac in bpy.data.actions]))
bpy.ops.export_scene.gltf(filepath=OUT_GLB,export_format="GLB",export_apply=True,export_animations=True,export_nla_strips=True,export_frame_step=1,export_frame_range=False,export_texcoords=True,export_normals=True,export_materials="EXPORT",export_tangents=True,export_force_sampling=True)
print("Export ->",OUT_GLB)
cam=bpy.data.cameras.new("PreviewCam");co=bpy.data.objects.new("PreviewCam",cam);s.collection.objects.link(co);co.location=(0,1.0,2.8);t=Vector((0,0.9,0));d=t-co.location;co.rotation_euler=d.to_track_quat("-Z","Y").to_euler();s.camera=co
try:bpy.ops.render.render(write_still=True);print("Preview rendered")
except Exception as e:print("Render err:",e)