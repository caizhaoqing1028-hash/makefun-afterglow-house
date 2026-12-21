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


def enamel_white(seed=190):
    chips = s3d.pattern("cells", 20, seed=seed).levels(0.85, 0.97)
    stain = s3d.pattern("perlin", 80, octaves=3, seed=seed + 1)
    return s3d.texture(200, px=256, height=-0.1 * chips,
                       color=(0.75 + 0.2 * stain - 0.9 * chips, "#121212", "#5c5a54", "#a29f96"), roughness=(stain, 0.15, 0.45))


def clawfoot_bath():
    """A roll-top bath on four iron claw feet, a dark tide line inside, a plug chain."""
    tub = s3d.loft("bath_tub", s3d.station(0, 1500, 640, n=3), s3d.station(420, 1650, 760, n=3), s3d.station(560, 1700, 790, n=3), tip=("flat", "flat"))
    tub = s3d.shell(tub, 25, open="end")
    tub = s3d.at(tub, z=160)
    rim = s3d.at(s3d.torus("bath_rim", 1700, 50), z=720)
    s3d.scale(rim, (1.0, 0.465, 1.0))
    body = s3d.group("bath_body", tub, rim)
    finish(body, "ceramic", enamel_white())
    feet = [s3d.at(s3d.loft("claw_foot", s3d.station(0, 70, 70), s3d.station(80, 50, 50), s3d.station(170, 90, 80), tip=("round", "flat")), x=sx * 560, y=sy * 200) for sx in (-1, 1) for sy in (-1, 1)]
    taps = [s3d.at(s3d.wire("bath_tap", [(0, 0, 0), (0, 0, 120), (60, 0, 160)], 30, fillet=30), x=-760, y=sy * 90, z=720) for sy in (-1, 1)]
    chain = s3d.at(s3d.wire("plug_chain", [(-600, 0, 720), (-640, 0, 500), (-620, 0, 200)], 6), z=0)
    metal = s3d.group("bath_metal", *feet, *taps, chain)
    finish(metal, "painted_metal", tarnished_metal(seed=191))
    water = s3d.at(s3d.box("bath_water", 1350, 520, 6), z=420)
    s3d.soften(water, 3)
    s3d.material(water, "water", color="#121512")
    return s3d.group("clawfoot_bath", body, metal, water)


def basin():
    """A pedestal basin with a cracked bowl; the game hangs the mirror over it."""
    pedestal = s3d.revolve("basin_pedestal", [(0, 0), (160, 0), (110, 60), (90, 600), (130, 700), (0, 700)])
    bowl = s3d.at(s3d.shell(s3d.loft("basin_bowl", s3d.station(0, 300, 260, n=3), s3d.station(140, 600, 460, n=3), s3d.station(170, 620, 480, n=3), tip=("round", "flat")), 22, open="end"), z=690)
    china = s3d.group("basin_china", pedestal, bowl)
    finish(china, "ceramic", enamel_white(seed=192))
    taps = [s3d.at(s3d.wire("basin_tap", [(0, 0, 0), (0, 0, 90), (0, -60, 120)], 22, fillet=20), x=sx * 140, y=180, z=860) for sx in (-1, 1)]
    metal = s3d.group("basin_metal", *taps)
    finish(metal, "painted_metal", tarnished_metal(seed=193))
    return s3d.group("basin", china, metal)


PIECES = {"coal_heap": coal_heap, "well": well, "easel": easel, "clawfoot_bath": clawfoot_bath, "basin": basin}


if __name__ == "__main__":
    build(PIECES)
