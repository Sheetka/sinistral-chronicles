"""
scripts/blender/bevel.py - T0101 - the 1-segment bevel + smooth-normal pass.

Every low-poly builder in scripts/blender/*.py emits hard 90-degree boxes
(Builder.add(box / taper / prism / ball)).  This module is the T0101 softening
pass: chamfer every hard edge with ONE bevel segment, then shade-smooth the
mesh and bake weighted normals so the big flat faces keep their own normal
while the fresh chamfer catches the light.  The bold-ink dark-fantasy
silhouette survives; the "stack of cubes" read does not.

Scripted modelling only (D140) - run headless:

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/tree_oak.py

Usage (call it AFTER the object exists and its vertex groups are assigned -
bmesh carries the deform layer through the bevel, so the rigid weights stay
correct - and BEFORE the glTF export):

    import bevel
    obj = build_body().to_object(mats, arm=arm)
    bevel.soften(obj)                        # 1-segment chamfer, 45 deg cut-off
    bevel.soften(obj, width=0.02, angle=50)  # per-model width / angle

`width=0` skips the chamfer geometry and only runs the smooth + weighted
normal half (meshes whose edges are already under the angle cut-off, e.g.
the icosphere `rock_boulder`).
"""

import math

import bmesh
import bpy

# Chamfer width in world units (1 tile = 1 unit, the hero is ~1.5 u tall).
WIDTH = 0.008
# Edges whose face angle (degrees) reaches this are chamfered.  45 keeps the
# 90-degree box corners and leaves the 41.8-degree icosphere facets alone.
ANGLE = 45.0
# Weighted-normal blend - 50 is Blender's default: big flat faces dominate.
WEIGHT = 50


def _hard_edges(bm, angle_deg):
    """Every two-faced edge bent at or beyond `angle_deg` degrees."""
    limit = math.radians(angle_deg)
    out = []
    for e in bm.edges:
        if len(e.link_faces) != 2:
            continue              # open border or a non-manifold seam
        try:
            a = e.calc_face_angle()
        except ValueError:
            continue              # degenerate edge - nothing to chamfer
        if a >= limit:
            out.append(e)
    return out


def soften(obj, width=WIDTH, angle=ANGLE, weight=WEIGHT):
    """Chamfer every hard edge of `obj` with ONE bevel segment, then
    shade-smooth + bake weighted normals.  Returns `obj` for chaining."""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    if width and width > 0.0:
        edges = _hard_edges(bm, angle)
        if edges:
            bmesh.ops.bevel(bm, geom=edges, offset=width, offset_type="OFFSET",
                            segments=1, profile=0.5, affect="EDGES",
                            clamp_overlap=True, loop_slide=True)
    for f in bm.faces:
        f.smooth = True
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.update()
    _bake_weighted_normals(obj, weight)
    return obj


def _bake_weighted_normals(obj, weight):
    """Weighted Normal modifier, moved to the top of the stack and applied so
    the exported glTF carries the final normals (no modifier survives)."""
    mod = obj.modifiers.new("T0101_weighted_normals", "WEIGHTED_NORMAL")
    mod.weight = weight
    mod.keep_sharp = True
    # The target may already carry modifiers (e.g. the body has the
    # "Armature" modifier), so make obj the active, selected object
    # BEFORE moving the new modifier to the top of the stack.
    view = bpy.context.view_layer
    for o in view.objects:
        o.select_set(o is obj)
    view.objects.active = obj
    try:
        bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
    except Exception:
        pass                      # older/newer API: applying last is harmless
    view = bpy.context.view_layer
    for o in view.objects:
        o.select_set(o is obj)
    view.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
