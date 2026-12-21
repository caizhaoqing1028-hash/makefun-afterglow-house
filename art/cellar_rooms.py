"""The rooms beyond the cellar, modelled with sand3d (Apache-2.0), one GLB per piece.

blender -b --factory-startup -P art/run_sand3d.py -- art/cellar_rooms.py <absolute out dir> [piece ...]

Father's paint room, where he mixed the luminous paint: an easel with a dial half painted. The
coal store: a heap of coal against the wall and the old well, its lid dragged half off, a winch
and a bucket on a rope that goes down into the dark. Millimetres; fronts face -Y.
"""
import math
import os
import sys

import sand3d as s3d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furniture import faded_fabric, finish, old_wood, tarnished_metal, worn_paint  # noqa: E402
from shop import build, dark_walnut  # noqa: E402


def coal(seed=180):
    grain = s3d.pattern("cells", 12, seed=seed)
    return s3d.texture(150, px=256, height=0.3 * grain,
                       color=(0.2 + 0.3 * grain, "#050505", "#141414", "#262624"), roughness=(grain, 0.3, 0.7))


def coal_heap():
    """Coal heaped against a wall: lumps piled into a slumped mound, a shovel stuck in it."""
    lumps = []
    k = 0
    for ring in range(7):
        r = 900 - ring * 120
        n = 10 + (6 - ring) * 3
        for i in range(n):
            a = math.radians(i * 360 / n + ring * 17)
            if math.sin(a) > 0.35:  # the back of the heap is against the wall
                continue
            d = 120 + ((k * 37) % 70)
            lumps.append(s3d.at(s3d.sphere("lump", d), x=r * math.cos(a), y=r * math.sin(a) * 0.7, z=ring * 95, rz=k * 23))
            k += 1
    heap = s3d.group("coal_lumps", *lumps)
    finish(heap, "rock", coal())
    blade = s3d.at(s3d.box("shovel_blade", 260, 20, 300), x=200, y=-250, z=380, rx=-25, rz=10)
    shaft = s3d.at(s3d.cylinder("shovel_shaft", 34, 900), x=200, y=-330, z=560, rx=-25, rz=10)
    metal = s3d.group("shovel_metal", blade)
    finish(metal, "painted_metal", tarnished_metal(seed=181))
    wood = s3d.group("shovel_wood", shaft)
    finish(wood, "pine", old_wood(seed=182))
    return s3d.group("coal_heap", heap, metal, wood)


def stone(seed=183):
    blocks = s3d.pattern("cells", 90, seed=seed)
    moss = s3d.pattern("perlin", 160, octaves=3, seed=seed + 1)
    return s3d.texture(400, px=512, height=0.4 * blocks,
                       color=(0.35 + 0.35 * blocks - 0.2 * moss, "#141412", "#34332f", "#55534c"), roughness=(moss, 0.6, 0.95))


def well():
    """The old well: a ring of stone, a wooden lid dragged half off, a winch, a bucket on its rope."""
    ring = s3d.revolve("well_ring", [(520, 0), (700, 0), (700, 620), (680, 680), (520, 680), (520, 0)])
    finish(ring, "rock", stone())
    lid = s3d.at(s3d.cylinder("well_lid", 1300, 50), x=520, y=-200, z=680, rz=15)
    planks = [s3d.at(s3d.box("lid_batten", 90, 1100, 30), x=520 + o, y=-200, z=730, rz=15) for o in (-300, 0, 300)]
    posts = [s3d.at(s3d.box("winch_post", 110, 110, 1600), x=sx * 760) for sx in (-1, 1)]
    beam = s3d.at(s3d.cylinder("winch_drum", 160, 1500), z=1350, ry=90, x=-750)
    crank = s3d.at(s3d.wire("winch_crank", [(820, 0, 1350), (880, 0, 1350), (880, -220, 1350), (980, -220, 1350)], 30, fillet=30), x=0)
    wood = s3d.group("well_wood", lid, *planks, *posts, beam)
    finish(wood, "pine", old_wood(dark="#0e0b08", mid="#241c14", light="#3a2e22", seed=184))
    rope = s3d.at(s3d.cylinder("rope", 22, 1100), z=250)
    bucket = s3d.at(s3d.revolve("bucket", [(0, 0), (130, 0), (160, 260), (150, 260), (120, 10), (0, 10)]), x=-40, z=180)
    metal = s3d.group("well_metal", crank, bucket)
    finish(metal, "painted_metal", tarnished_metal(seed=185))
    rg = s3d.group("well_rope", rope)
    finish(rg, "fabric", faded_fabric(base="#3d372c", dark="#14110c", seed=186))
    dark = s3d.at(s3d.cylinder("well_dark", 1040, 10), z=300)
    s3d.material(dark, "painted_metal", color="#000000", roughness=1.0)
    return s3d.group("well", ring, wood, metal, rg, dark)


def easel():
    """A studio easel holding a board: the game lays a half-painted dial on it."""
    legs = [s3d.at(s3d.box("easel_leg", 50, 40, 1900), x=sx * 360, y=0, rx=-6, ry=-sx * 8) for sx in (-1, 1)]
    back = s3d.at(s3d.box("easel_back", 40, 40, 1800), y=420, rx=18)
    ledge = s3d.at(s3d.box("easel_ledge", 760, 90, 40), y=-60, z=780)
    clamp = s3d.at(s3d.box("easel_clamp", 120, 60, 60), y=-40, z=1560)
    wood = s3d.group("easel_wood", *legs, back, ledge, clamp)
    finish(wood, "pine", old_wood(dark="#17110b", mid="#3d3022", light="#5e4b36", seed=187))
    board = s3d.at(s3d.box("easel_board", 700, 24, 760), y=-50, z=810, rx=-6)
    finish(board, "pine", worn_paint(base="#2b2a26", under="#0e0e0c", tile=300, seed=188))
    return s3d.group("easel", wood, board)


PIECES = {"coal_heap": coal_heap, "well": well, "easel": easel}


if __name__ == "__main__":
    build(PIECES)
