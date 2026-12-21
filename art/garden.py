"""The garden behind the house, modelled with sand3d (Apache-2.0), one GLB per piece.

blender -b --factory-startup -P art/run_sand3d.py -- art/garden.py <absolute out dir> [piece ...]

A bare tree, a washing line on two T-posts (the game pegs the sheets on it), a stone bird bath and
a slatted garden bench. Millimetres; fronts face -Y.
"""
import math
import os
import sys

import sand3d as s3d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furniture import faded_fabric, finish, old_wood, tarnished_metal  # noqa: E402
from shop import build  # noqa: E402


def bark(seed=200):
    ridges = s3d.pattern("strands", (30, 3), seed=seed).warp(s3d.pattern("perlin", 40, seed=seed + 1), 6)
    return s3d.texture(300, px=256, height=0.4 * ridges,
                       color=(0.3 + 0.4 * ridges, "#0b0a08", "#1f1b16", "#36302a"), roughness=(ridges, 0.8, 1.0))


def limb(name, start, direction, length, d, depth, seed, parts):
    """One limb and, while depth lasts, two or three smaller limbs forking from its end."""
    sx, sy, sz = start
    dx, dy, dz = direction
    n = math.sqrt(dx * dx + dy * dy + dz * dz)
    dx, dy, dz = dx / n, dy / n, dz / n
    bend = ((seed * 37) % 11 - 5) * 0.04
    mid = (sx + dx * length * 0.5 + bend * length, sy + dy * length * 0.5 - bend * length, sz + dz * length * 0.5)
    end = (sx + dx * length, sy + dy * length, sz + dz * length - abs(bend) * length * 0.3)
    parts.append(s3d.wire(name, s3d.spline([start, mid, end]), [(0, d), (1, d * 0.62)]))
    if depth == 0:
        return
    for k in range(2 + seed % 2):
        a = (k * 2.4 + seed * 1.3)
        ndx = dx * 0.6 + math.cos(a) * 0.55
        ndy = dy * 0.6 + math.sin(a) * 0.55
        ndz = dz * 0.6 + 0.35
        limb(name, end, (ndx, ndy, ndz), length * 0.68, d * 0.6, depth - 1, seed * 3 + k + 1, parts)


def bare_tree():
    """A dead tree, its trunk leaning, its limbs forked three times into bare twigs."""
    parts = []
    limb("tree_limb", (0, 0, 0), (0.08, 0.05, 1), 2600, 380, 3, 1, parts)
    tree = s3d.group("bare_tree", *parts)
    return finish(tree, "bark", bark())


def washing_line():
    """Two T-posts and the line between them, with three sheets still pegged out."""
    span = 5200
    posts = []
    for sx in (-1, 1):
        posts.append(s3d.at(s3d.box("line_post", 90, 90, 2100), x=sx * span / 2))
        posts.append(s3d.at(s3d.box("line_arm", 90, 700, 80), x=sx * span / 2, z=2020))
    wood = s3d.group("line_wood", *posts)
    finish(wood, "pine", old_wood(dark="#0f0c09", mid="#2a2119", light="#40342a", seed=201))
    lines = [s3d.wire("line", s3d.spline([(-span / 2, sy * 300, 2040), (0, sy * 300, 1880), (span / 2, sy * 300, 2040)]), 8) for sy in (-1, 1)]
    lg = s3d.group("lines", *lines)
    finish(lg, "fabric", faded_fabric(base="#5a564c", dark="#1a1814", seed=202))
    return s3d.group("washing_line", wood, lg)


def bird_bath():
    bath = s3d.revolve("bird_bath", [(0, 0), (260, 0), (240, 60), (110, 120), (90, 700), (180, 760), (330, 800), (340, 860), (300, 860), (260, 820), (0, 810)])
    s3d.material(bath, "concrete", color="#4a4943", roughness=0.9)
    water = s3d.at(s3d.cylinder("bath_water", 560, 6), z=838)
    s3d.material(water, "water", color="#0e100e")
    return s3d.group("bird_bath", bath, water)


def garden_bench():
    w = 1500
    slats = [s3d.at(s3d.box("seat_slat", w, 80, 30), y=-160 + i * 105, z=430) for i in range(4)]
    back = [s3d.at(s3d.box("back_slat", w, 30, 80), y=220, z=520 + i * 110, rx=-12) for i in range(3)]
    wood = s3d.group("bench_wood", *slats, *back)
    finish(wood, "pine", old_wood(dark="#100d0a", mid="#2c241b", light="#463a2e", seed=204))
    ends = []
    for sx in (-1, 1):
        ends.append(s3d.at(s3d.wire("bench_end", [(0, -220, 0), (0, -180, 430), (0, 200, 430), (0, 260, 900)], 40, fillet=60), x=sx * (w / 2 - 80)))
        ends.append(s3d.at(s3d.wire("bench_leg", [(0, 200, 0), (0, 180, 430)], 40), x=sx * (w / 2 - 80)))
    iron = s3d.group("bench_iron", *ends)
    finish(iron, "painted_metal", tarnished_metal(seed=205))
    return s3d.group("garden_bench", wood, iron)


PIECES = {"bare_tree": bare_tree, "washing_line": washing_line, "bird_bath": bird_bath, "garden_bench": garden_bench}


if __name__ == "__main__":
    build(PIECES)
