"""
T0115 - char_female: the slim-waisted modular character rig (~1.48 u).

Run headless from the repo root:

  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" ^
      --background --python scripts/blender/char_female.py

then embed:  node scripts/convert-3d-model.js assets/models/char_female.glb
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import char_kit as K

if __name__ == "__main__":
    K.finish("char_female")
