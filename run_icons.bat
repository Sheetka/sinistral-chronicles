@echo off
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --factory-startup --background --python scripts/blender/render_item_icons.py -- --src assets/cc0/weapons_glb --out assets/icons/weapons > blender_run.log 2>&1
