# 3D Character & Animation Pipeline

- **Base Hero Mesh (`T0169`):** Use MPFB2 (`bl_ext.blender_org.mpfb.services.*`) in headless Blender 5.3.1 to generate `Body A` (`base_hero_male`) in a symmetrical A-pose as the single shared base body. Assign the dark briefs material directly to the pelvis/upper-thigh faces of the body mesh (never a separate blocky `briefs_*` mesh).
- **Post-Processing (`T0163`):** Run raw `.glb`/`.fbx` models from `assets/raw/` through `scripts/blender_postprocess.py` to normalize scale, set bottom-center origins, recalculate normals, and export LOD0/1/2 to `assets/export/` (plus `512x512` PNG previews to `assets/previews/`).
- **Animations (`T0170`):** Use Mixamo `.fbx` (`Without Skin`) clips placed in `assets/animations/mixamo/` and retarget them onto the MPFB2 skeleton via `scripts/blender/retarget_mixamo.py` (covering overworld `idle`/`walk`/`run`, per-weapon battle `idle`/`attack`, `cast_magic`, `defend`, `hit`, `death`).
- **Equipment & Hair:** Keep base bodies bald with minimal briefs so modular armor, weapons, and hairstyles attach cleanly to bone sockets without clipping.
