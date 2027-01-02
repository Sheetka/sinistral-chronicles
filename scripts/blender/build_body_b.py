import bpy,os,sys,functools
from mathutils import Vector
print=functools.partial(print,flush=True)
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FEMALE=ROOT+r"\assets\cc0\quaternius\base_characters\Exports\Godot - UE\Female.glb"
UAL1=ROOT+r"\assets\cc0\quaternius\animations\Universal Animation Library[Standard]\Unreal-Godot\UAL1_Standard.glb"
UAL2=ROOT+r"\assets\cc0\quaternius\animations_ual2\Universal Animation Library 2[Standard]\Unreal-Godot\UAL2_Standard.glb"
OUT_GLB=ROOT+r"\assets\models\body_b.glb"
PREVIEW_PNG=ROOT+r"\assets\previews\body_b.png"
print("=== T0188 Phase: Build body_b (walk + idle) ===")
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
def clean():
 for o in list(s.objects):
  if o.type!="MESH":bpy.data.objects.remove(o,do_unlink=True)
clean()
bpy.ops.import_scene.gltf(filepath=FEMALE)
arm=[o for o in s.objects if o.type=="ARMATURE"][0]
print("Female armature:",arm.name)
female_obj_names=set(o.name for o in s.objects)
# Import animations
bpy.ops.import_scene.gltf(filepath=UAL1)
bpy.ops.import_scene.gltf(filepath=UAL2)
# Collect all actions by name
acts={act.name:act for act in bpy.data.actions}
print("Actions found:",list(acts.keys()))
print("Materials in:",[m.name for m in bpy.data.materials])
for o,n in[("MI_Human_Male","skin"),("MI_Hair_1","hair"),("MI_Eyes","skin"),("MI_Human_Female","skin"),("MI_Hair_Female","hair"),("MI_Eyes_Female","skin")]:
 if o in bpy.data.materials:bpy.data.materials[o].name=n;print("Mat:",o,"->",n)
for m in list(bpy.data.materials):
 low=m.name.lower()
 if low in("skin","hair"):continue
 if "hair" in low:m.name="hair"
 elif "eye" in low or "human" in low or "skin" in low:m.name="skin"
 if m.name in("skin","hair"):print("Mat(fuzzy):",m.name)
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
# Delete non-Female objects (Mannequin etc.)
for o in list(s.objects):
    if o.name not in female_obj_names:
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
# Purge non-target actions so only the 13 target clips export
keep=set(["idle","walk","jog","battle_idle","attack","cast","hit","downed","chop","mine","fish","parry","skill_forage","idle_lantern","idle_fold_arms","idle_talking"])
for ac in list(bpy.data.actions):
 if ac.name not in keep:
  bpy.data.actions.remove(ac)
print("Actions kept:",sorted([ac.name for ac in bpy.data.actions]))
bpy.ops.export_scene.gltf(filepath=OUT_GLB,export_format="GLB",export_apply=True,export_animations=True,export_nla_strips=True,export_frame_step=1,export_frame_range=False,export_texcoords=True,export_normals=True,export_materials="EXPORT",export_tangents=True,export_force_sampling=True)
print("Export ->",OUT_GLB)
# --- 512x512 preview: lit, auto-framed on the silhouette + mandatory pixel gate ---
import math,numpy as np
s.render.engine="CYCLES";s.cycles.device="CPU";s.cycles.samples=24
s.render.resolution_x=512;s.render.resolution_y=512;s.render.resolution_percentage=100
s.render.image_settings.file_format="PNG";s.render.image_settings.color_mode="RGBA"
s.view_settings.view_transform="Standard";s.render.film_transparent=True
if s.world is None:s.world=bpy.data.worlds.new("PrevWorld")
s.world.use_nodes=True
bgn=s.world.node_tree.nodes.get("Background")
if bgn:bgn.inputs[0].default_value=(0.62,0.64,0.68,1.0)
def _sun(n,dirn,e,col):
 d=bpy.data.lights.new(n,"SUN");d.energy=e;d.angle=math.radians(8.0);d.color=col
 o=bpy.data.objects.new(n,d);s.collection.objects.link(o)
 o.rotation_euler=Vector(dirn).to_track_quat("-Z","Y").to_euler();return o
_sun("Key",(-0.5,-0.7,-0.6),4.0,(1.0,0.9,0.72))
_sun("Fill",(0.8,-0.3,-0.2),1.5,(0.72,0.80,1.0))
_sun("Rim",(0.2,0.85,-0.4),2.5,(0.82,0.90,1.0))
dg=bpy.context.evaluated_depsgraph_get()
pts=[]
for o in s.objects:
 if o.type!="MESH":continue
 ev=o.evaluated_get(dg);m=ev.to_mesh()
 for v in m.vertices:pts.append(ev.matrix_world@v.co)
 ev.to_mesh_clear()
xs=[p.x for p in pts];ys=[p.y for p in pts];zs=[p.z for p in pts]
center=Vector(((min(xs)+max(xs))/2,(min(ys)+max(ys))/2,(min(zs)+max(zs))/2))
span=max(max(xs)-min(xs),max(ys)-min(ys),max(zs)-min(zs))
cd=bpy.data.cameras.new("PreviewCam");cd.type="ORTHO";cd.ortho_scale=span*1.35
cd.clip_start=0.01;cd.clip_end=100.0
co=bpy.data.objects.new("PreviewCam",cd);s.collection.objects.link(co)
co.location=center+Vector((0.45,-1.0,0.12)).normalized()*(span*3.0)
co.rotation_euler=(center-co.location).to_track_quat("-Z","Y").to_euler()
s.camera=co
TMP=PREVIEW_PNG+".tmp.png"
def _mask(p):
 im=bpy.data.images.load(p);ww,hh=im.size
 arr=np.array(im.pixels,dtype=np.float32).reshape(hh,ww,4)
 bpy.data.images.remove(im,do_unlink=True)
 return arr[...,3]>0.5,ww,hh
for attempt in range(4):
 s.render.filepath=TMP;bpy.ops.render.render(write_still=True)
 m,w,h=_mask(TMP)
 if not m.any():cd.ortho_scale*=0.5;continue
 yp,xp=np.where(m)
 bxc=(xp.min()+xp.max()+1)/2.0/w;byc=(yp.min()+yp.max()+1)/2.0/h
 bw=(xp.max()-xp.min()+1)/float(w);bh=(yp.max()-yp.min()+1)/float(h)
 border=bool(xp.min()==0 or yp.min()==0 or xp.max()==w-1 or yp.max()==h-1)
 print("  frame pass %d: cover=%.1f%% bbox=%.2fx%.2f border=%s"%(attempt,m.mean()*100,bw,bh,border))
 fit=0.90/max(bw,bh)
 if abs(fit-1.0)<0.06 and abs(bxc-0.5)<0.02 and abs(byc-0.5)<0.02 and not border:break
 cd.ortho_scale/=fit
 q=co.matrix_world.to_quaternion()
 co.location=co.location+q@Vector((1,0,0))*((bxc-0.5)*cd.ortho_scale)+q@Vector((0,1,0))*((byc-0.5)*cd.ortho_scale)
 bpy.context.view_layer.update()
img=bpy.data.images.load(TMP);w,h=img.size
px=np.array(img.pixels,dtype=np.float32).reshape(h,w,4)
a=px[...,3:4];grey=np.array([0.55,0.57,0.61],dtype=np.float32)
px[...,:3]=px[...,:3]*a+grey*(1.0-a);px[...,3]=1.0
img.pixels=px.flatten().tolist();img.save_render(filepath=PREVIEW_PNG,scene=s)
bpy.data.images.remove(img,do_unlink=True)
try:os.remove(TMP)
except OSError:pass
# Mandatory render pixel gate (.clinerules/02-3d-art-audio.md).
img=bpy.data.images.load(PREVIEW_PNG);w,h=img.size
px=np.array(img.pixels,dtype=np.float32).reshape(h,w,4)
rgb=np.where(px[...,:3]<=0.0031308,px[...,:3]*12.92,1.055*np.power(np.clip(px[...,:3],0,1),1/2.4)-0.055)
bg=np.median(rgb.reshape(-1,3),axis=0)
mask=np.abs(rgb-bg).max(axis=2)>0.06
lum=0.2126*rgb[...,0]+0.7152*rgb[...,1]+0.0722*rgb[...,2]
mean_b=float(lum[mask].mean())*255 if mask.any() else 0.0
cover=float(mask.mean());ys2,xs2=np.where(mask)
border2=bool(xs2.size) and bool(xs2.min()==0 or ys2.min()==0 or xs2.max()==w-1 or ys2.max()==h-1)
bpy.data.images.remove(img,do_unlink=True)
print("preview check: mean=%.1f/255 cover=%.1f%% border=%s"%(mean_b,cover*100,border2))
if mean_b<25:raise RuntimeError("preview mean brightness %.1f < 25/255"%mean_b)
if cover<0.10 or cover>0.90:raise RuntimeError("preview coverage %.1f%% outside 10-90%%"%(cover*100))
if border2:raise RuntimeError("preview model touches the image border")
print("Preview OK",PREVIEW_PNG)
