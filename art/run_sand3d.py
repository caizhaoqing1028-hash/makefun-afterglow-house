"""Runs one of our art programs inside Blender with sand3d importable.

blender -b --factory-startup -P art/run_sand3d.py -- <program.py> <args...>
SAND3D_SRC names sand3d's src directory (it is not shipped in this repository).
"""
import os
import runpy
import sys

sys.path.insert(0, os.environ.get("SAND3D_SRC", r"E:/赏金猎人/_tools/modeling-trial/vendor/sand3d/src"))
args = sys.argv[sys.argv.index("--") + 1:]
sys.argv = args
runpy.run_path(args[0], run_name="__main__")
