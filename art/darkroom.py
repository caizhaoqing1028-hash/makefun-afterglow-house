"""The darkroom and the conservatory, modelled with sand3d (Apache-2.0), one GLB per piece.

blender -b --factory-startup -P art/run_sand3d.py -- art/darkroom.py <absolute out dir> [piece ...]

Lena Merrow's darkroom: the wet bench with its sink and three trays, the enlarger, the safelight
the game lights green, a shelf of chemicals and paper. The conservatory beside it: a fan-backed
wicker chair, a palm dead in its pot, pots of dry stalks on an iron stand, the potting bench.
Millimetres; fronts face -Y.
"""
import math
import os
import sys

import sand3d as s3d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furniture import faded_fabric, finish, old_wood, tarnished_metal, worn_paint  # noqa: E402
from shop import build  # noqa: E402


def enamel(base="#8d8b84", seed=110):
    chips = s3d.pattern("cells", 25, seed=seed).levels(0.82, 0.95)
    stain = s3d.pattern("perlin", 90, octaves=3, seed=seed + 1)
    return s3d.texture(200, px=256, height=-0.1 * chips,
                       color=(0.7 + 0.2 * stain - 0.8 * chips, "#121212", "#55534e", base),
                       roughness=(stain, 0.2, 0.5))


def brown_glass():
    return dict(kind="glass", color="#3a2a18")


def wet_bench():
    """A long bench painted black: a lead-lined sink, three developing trays, bottles, tongs."""
    w, d, h = 2400, 640, 900
    top = s3d.at(s3d.box("bench_top", w, d, 40), z=h - 40)
    carcass = s3d.box("bench_carcass", w - 40, d - 60, h - 140)
    for i in range(4):
        s3d.pocket(carcass, s3d.rect(w / 4 - 90, h - 260, r=8), depth=8, on=carcass.face("-Y").move(x=-w / 2 + w / 8 + i * w / 4, y=(h - 140) / 2))
    carcass = s3d.at(carcass, y=10, z=100)
    kick = s3d.at(s3d.box("kick", w - 80, d - 120, 100), y=20)
    splash = s3d.at(s3d.box("splashback", w, 30, 420), y=d / 2 - 15, z=h)
    shelf = s3d.at(s3d.box("splash_shelf", w, 180, 24), y=d / 2 - 90, z=h + 420)
    wood = s3d.group("bench_wood", top, carcass, kick, splash, shelf)
    finish(wood, "painted_metal", worn_paint(base="#262624", under="#0b0b0a", tile=300, seed=111))
    sink = s3d.at(s3d.shell(s3d.box("sink", 640, 460, 180), 12, open="top"), x=w / 2 - 400, y=-20, z=h - 140)
    tap = s3d.at(s3d.wire("tap", [(0, 0, 0), (0, 0, 260), (0, -120, 320), (0, -200, 260)], 24, fillet=40), x=w / 2 - 400, y=200, z=h)
    trays = [s3d.at(s3d.shell(s3d.box("tray", 420, 340, 60), 6, open="top"), x=-w / 2 + 300 + i * 470, y=-40, z=h) for i in range(3)]
    liquid = [s3d.at(s3d.box("tray_liquid", 400, 320, 4), x=-w / 2 + 300 + i * 470, y=-40, z=h + 30) for i in range(3)]
    sinkg = s3d.group("sink_trays", sink, *trays)
    finish(sinkg, "ceramic", enamel())
    lg = s3d.group("developer", *liquid)
    s3d.material(lg, "water", color="#20221c")
    tg = s3d.group("tap_g", tap)
    finish(tg, "chrome", tarnished_metal(seed=112))
    bottles = []
    for i, (x, hb) in enumerate([(-900, 240), (-820, 200), (-740, 260), (-640, 180), (300, 220), (380, 240)]):
        b = s3d.revolve("bottle", [(0, 0), (45, 0), (48, 10), (48, hb * 0.7), (20, hb * 0.85), (16, hb), (0, hb)])
        bottles.append(s3d.at(b, x=x, y=d / 2 - 90, z=h + 444))
    bg = s3d.group("bottles", *bottles)
    s3d.material(bg, "glass", color="#3a2a18")
    tongs = [s3d.at(s3d.box("tong", 14, 220, 6), x=-w / 2 + 300 + i * 470 + 120, y=-40, z=h + 62, rz=20) for i in range(3)]
    timer = s3d.at(s3d.revolve("timer", [(0, 0), (70, 0), (70, 40), (60, 50), (0, 50)]), x=-80, y=180, z=h, rx=-70)
    metal = s3d.group("bench_metal", *tongs, timer)
    finish(metal, "painted_metal", tarnished_metal(seed=113))
    return s3d.group("wet_bench", wood, sinkg, lg, tg, bg, metal)


def enlarger():
    """A photographic enlarger on its own table: baseboard, column, bellows and lamphouse."""
    table_top = s3d.at(s3d.box("table_top", 800, 700, 36), z=820)
    legs = [s3d.at(s3d.box("table_leg", 50, 50, 820), x=sx * 350, y=sy * 300) for sx in (-1, 1) for sy in (-1, 1)]
    tw = s3d.group("table_wood", table_top, *legs)
    finish(tw, "painted_metal", worn_paint(base="#2a2a28", under="#0b0b0a", tile=300, seed=114))
    base = s3d.at(s3d.box("baseboard", 560, 620, 24), z=856)
    easel = s3d.at(s3d.box("easel", 300, 240, 10), y=-80, z=880)
    column = s3d.at(s3d.cylinder("column", 50, 1050), y=250, z=880, rx=-8)
    arm = s3d.at(s3d.box("carriage", 80, 300, 80), y=110, z=1450)
    head = s3d.at(s3d.box("negative_stage", 200, 220, 40), y=-20, z=1330)
    bellows = s3d.loft("bellows", *[s3d.station(i * 30, 170 if i % 2 else 150, 170 if i % 2 else 150) for i in range(8)], tip=("flat", "flat"))
    bellows = s3d.at(bellows, y=-20, z=1120)
    lens = s3d.at(s3d.cylinder("lens", 70, 80), y=-20, z=1050)
    lamphouse = s3d.at(s3d.revolve("lamphouse", [(0, 0), (120, 0), (130, 60), (90, 220), (40, 260), (0, 260)]), y=-20, z=1370)
    vent = s3d.at(s3d.cylinder("vent", 50, 60), y=-20, z=1620)
    machine = s3d.group("enlarger_metal", base, column, arm, head, lens, lamphouse, vent)
    finish(machine, "painted_metal", worn_paint(base="#3c3c39", under="#111110", tile=150, seed=115))
    bg = s3d.group("bellows_g", bellows)
    finish(bg, "leather", faded_fabric(base="#1d1d1c", dark="#060606", seed=116))
    eg = s3d.group("easel_g", easel)
    s3d.material(eg, "painted_metal", color="#8a877f", roughness=0.6)
    return s3d.group("enlarger", tw, machine, bg, eg)


def safelight():
    """The safelight: a little tin hood on a wall bracket, a filter the game makes glow green."""
    bracket = s3d.at(s3d.box("bracket", 40, 120, 30), y=60)
    hood = s3d.box("hood", 220, 140, 170)
    s3d.pocket(hood, s3d.rect(170, 120, r=10), depth=6, on=hood.face("-Y").move(y=85))
    hood = s3d.at(hood, z=-85)
    tin = s3d.group("safelight_tin", bracket, hood)
    finish(tin, "painted_metal", worn_paint(base="#2b2c2a", under="#0d0d0c", tile=100, seed=117))
    filt = s3d.at(s3d.box("safelight_filter", 170, 4, 120), y=-66, z=-60)
    s3d.material(filt, "glass", color="#2f6a48")
    flex = s3d.at(s3d.wire("flex", [(0, 60, 0), (60, 70, -200), (40, 60, -600)], 8), z=-85)
    s3d.material(flex, "rubber", color="#111111")
    return s3d.group("safelight", tin, filt, flex)


def paper_shelf():
    """A wall shelf of photographic paper boxes, a stack of contact sheets, a jug."""
    w = 1300
    boards = [s3d.at(s3d.box("shelf_board", w, 260, 24), z=z) for z in (0, 380)]
    brackets = [s3d.at(s3d.box("shelf_bracket", 24, 240, 200), x=sx * (w / 2 - 80), z=-200) for sx in (-1, 1)]
    wood = s3d.group("shelf_wood", *boards, *brackets)
    finish(wood, "pine", old_wood(dark="#0f0b08", mid="#241a12", light="#3b2c1f", seed=118))
    boxes = [s3d.at(s3d.box("paper_box", 280, 220, 60 + (i % 3) * 20), x=-w / 2 + 180 + (i % 4) * 300, y=0, z=24 + (i // 4) * 380, rz=(i % 2) * 4) for i in range(7)]
    for b in boxes:
        s3d.soften(b, 3)
    bx = s3d.group("paper_boxes", *boxes)
    finish(bx, "fabric", faded_fabric(base="#5a564c", dark="#1e1c18", seed=119))
    jug = s3d.at(s3d.revolve("measure_jug", [(0, 0), (60, 0), (64, 160), (60, 160), (0, 10)]), x=w / 2 - 150, z=404)
    s3d.material(jug, "glass", color="#9a9a94")
    return s3d.group("paper_shelf", wood, bx, jug)


# ---- the conservatory -------------------------------------------------------------------------

def wicker(seed=120):
    weave = (s3d.pattern("stripes", (8, 1e6)) * 0.5 + s3d.pattern("stripes", (1e6, 8)) * 0.5).warp(s3d.pattern("perlin", 30, seed=seed), 1.5)
    tone = s3d.pattern("perlin", 120, octaves=2, seed=seed + 1)
    return s3d.texture(80, px=256, height=0.35 * weave,
                       color=(0.35 + 0.4 * weave + 0.25 * tone, "#110e0a", "#332c22", "#4e4536"),
                       roughness=(weave, 0.7, 0.95))


def wicker_chair():
    """A fan-backed wicker chair: a round seat on a skirted base, the fan rising behind."""
    base = s3d.loft("wicker_base", s3d.station(0, 620, 600), s3d.station(400, 560, 540), s3d.station(430, 600, 580), tip=("flat", "flat"))
    cushion = s3d.at(s3d.cylinder("seat_cushion", 540, 70), z=430)
    s3d.scale(cushion, (1.0, 0.95, 1.0))
    s3d.soften(cushion, 25)
    pts = []
    for i in range(25):
        a = math.radians(200 - 220 * i / 24)
        pts.append((400 * math.cos(a), 420 + 400 * math.sin(a) * 1.1))
    fan = s3d.extrude("fan_back", s3d.poly([(-260, 0), (260, 0)] + [(x, y) for x, y in reversed(pts) if y > 0]), 40)
    fan = s3d.at(fan, y=260, z=430, rx=80)
    arms = [s3d.at(s3d.torus("arm_roll", 520, 60), z=600, x=0, y=60, ry=0)]
    s3d.scale(arms[0], (1.0, 0.9, 0.6))
    arms[0] = s3d.split(arms[0], s3d.Frame(origin=(0, -40, 0), normal=(0, 1, 0)), keep="above")
    body = s3d.group("wicker_body", base, fan, *arms)
    finish(body, "pine", wicker())
    finish(cushion, "fabric", faded_fabric(base="#4b483f", dark="#1a1814", seed=121))
    return s3d.group("wicker_chair", body, cushion)


def terracotta(seed=122):
    salt = s3d.pattern("perlin", 60, octaves=3, seed=seed)
    return s3d.texture(200, px=256, height=0.05 * salt,
                       color=(0.4 + 0.5 * salt, "#2a2019", "#5a4535", "#7a6a5a"),
                       roughness=(salt, 0.8, 1.0))


def dry_stalk(name, base, lean, height, droop, seed):
    """One dead stalk: rises, leans, droops at the end."""
    bx, by = base
    a = math.radians(lean)
    pts = [(bx, by, 0), (bx + math.cos(a) * height * 0.15, by + math.sin(a) * height * 0.15, height * 0.45),
           (bx + math.cos(a) * height * 0.45, by + math.sin(a) * height * 0.45, height * 0.85),
           (bx + math.cos(a) * height * (0.6 + droop), by + math.sin(a) * height * (0.6 + droop), height * (0.9 - droop))]
    return s3d.wire(name, s3d.spline(pts), [(0, 12), (1, 3)])


def dead_palm():
    """A tall palm dead in its urn: a bare trunk, fronds hanging down like broken umbrellas."""
    pot = s3d.revolve("urn", [(0, 0), (160, 0), (180, 40), (260, 360), (280, 420), (250, 440), (0, 440)])
    finish(pot, "ceramic", terracotta())
    soil = s3d.at(s3d.cylinder("soil", 480, 20), z=420)
    s3d.material(soil, "soil", color="#1a1612")
    trunk = s3d.at(s3d.wire("trunk", s3d.spline([(0, 0, 0), (20, 10, 600), (-30, 0, 1200), (10, -20, 1650)]), [(0, 110), (1, 60)]), z=430)
    fronds = []
    for k in range(9):
        a = math.radians(40 * k + 10)
        r0, r1 = 120, 650 + (k % 3) * 150
        drop = 500 + (k % 4) * 180
        pts = [(0, 0, 0), (r0 * math.cos(a), r0 * math.sin(a), 200), (r1 * 0.6 * math.cos(a), r1 * 0.6 * math.sin(a), 120), (r1 * math.cos(a), r1 * math.sin(a), -drop)]
        frond = s3d.sweep("frond", s3d.rect(140, 6), s3d.spline(pts), scale=0.15)
        fronds.append(s3d.at(frond, z=2080))
    plant = s3d.group("palm_dead", trunk, *fronds)
    dry = s3d.pattern("strands", (40, 2), seed=4)
    finish(plant, "bark", s3d.texture(200, px=256, height=0.2 * dry,
                                      color=(0.35 + 0.45 * dry, "#16120c", "#3f3526", "#6a5c44"), roughness=(dry, 0.8, 1.0)))
    return s3d.group("dead_palm", pot, soil, plant)


def pot_of_stalks(name, d=300, seed=0):
    pot = s3d.revolve("pot", [(0, 0), (d * 0.36, 0), (d * 0.5, d * 0.85), (d * 0.54, d * 0.9), (d * 0.5, d * 0.95), (0, d * 0.95)])
    finish(pot, "ceramic", terracotta(seed=123 + seed))
    stalks = [dry_stalk("stalk", ((k % 3 - 1) * d * 0.12, (k // 3 - 1) * d * 0.12), 40 * k + seed * 17, 500 + 90 * ((k * 7 + seed) % 5), 0.15 + 0.07 * (k % 3), k)
              for k in range(7)]
    sg = s3d.at(s3d.group("stalks", *stalks), z=d * 0.92)
    finish(sg, "bark", s3d.texture(100, px=128, color=(s3d.pattern("perlin", 20, seed=seed), "#1a150e", "#4d412f")))
    return s3d.group(name, pot, sg)


def plant_stand():
    """A wrought-iron stand of three curved tiers, each with a pot of dry stalks."""
    legs = [s3d.wire("stand_leg", s3d.spline([(sx * 380, 0, 0), (sx * 360, 0, 500), (sx * 200, 0, 1100)]), 22) for sx in (-1, 1)]
    tiers = [s3d.at(s3d.torus("tier_ring", 300 - i * 30, 14), x=-240 + i * 240, z=300 + i * 350) for i in range(3)]
    rails = [s3d.at(s3d.cylinder("rail", 14, 760), x=-380, z=300 + i * 350, ry=90) for i in range(2)]
    iron = s3d.group("stand_iron", *legs, *tiers, *rails)
    finish(iron, "painted_metal", worn_paint(base="#2e302d", under="#0e0f0d", tile=120, seed=124))
    pots = [s3d.at(pot_of_stalks("pot_%d" % i, 260 - i * 20, seed=i), x=-240 + i * 240, z=300 + i * 350) for i in range(3)]
    return s3d.group("plant_stand", iron, *pots)


def potting_bench():
    """A slatted potting bench: stacked pots, a trowel, a watering can, a sack of old compost."""
    w, d, h = 1500, 560, 860
    slats = [s3d.at(s3d.box("slat", w, d / 6 - 14, 28), y=-d / 2 + d / 12 + i * d / 6, z=h - 28) for i in range(6)]
    legs = [s3d.at(s3d.box("leg", 60, 60, h - 28), x=sx * (w / 2 - 50), y=sy * (d / 2 - 50)) for sx in (-1, 1) for sy in (-1, 1)]
    shelf = [s3d.at(s3d.box("low_slat", w - 120, d / 4 - 14, 22), y=-d / 2 + d / 8 + i * d / 4, z=220) for i in range(4)]
    wood = s3d.group("bench_wood", *slats, *legs, *shelf)
    finish(wood, "pine", old_wood(dark="#17120c", mid="#3a2f22", light="#5c4c38", seed=125))
    stack = [s3d.at(s3d.revolve("stacked_pot", [(0, 0), (60, 0), (85, 140), (80, 140), (55, 10), (0, 10)]), x=-500, z=h + i * 40) for i in range(4)]
    sg = s3d.group("pot_stack", *stack)
    finish(sg, "ceramic", terracotta(seed=126))
    can = s3d.revolve("can_body", [(0, 0), (110, 0), (110, 220), (90, 240), (0, 240)])
    spout = s3d.wire("can_spout", [(100, 0, 40), (280, 0, 260)], [(0, 40), (1, 22)])
    rose = s3d.at(s3d.cone("can_rose", 40, 40, d2=80), x=280, z=260, ry=50)
    handle = s3d.at(s3d.torus("can_handle", 220, 20), z=240, rx=90)
    can = s3d.at(s3d.group("watering_can", can, spout, rose, handle), x=350, y=40, z=h)
    trowel = s3d.at(s3d.box("trowel", 90, 260, 6), x=0, y=-120, z=h, rz=30)
    metal = s3d.group("bench_metal", can, trowel)
    finish(metal, "painted_metal", worn_paint(base="#3e403b", under="#121311", tile=150, seed=127))
    sack = s3d.at(s3d.loft("sack", s3d.station(0, 420, 300), s3d.station(300, 400, 280), s3d.station(520, 260, 200), tip=("flat", "round")), x=-300, z=0)
    s3d.displace(sack, 25, 120, seed=8)
    finish(sack, "fabric", faded_fabric(base="#4a4335", dark="#1a160f", seed=128))
    return s3d.group("potting_bench", wood, sg, metal, sack)


PIECES = {
    "wet_bench": wet_bench,
    "enlarger": enlarger,
    "safelight": safelight,
    "paper_shelf": paper_shelf,
    "wicker_chair": wicker_chair,
    "dead_palm": dead_palm,
    "plant_stand": plant_stand,
    "potting_bench": potting_bench,
}


if __name__ == "__main__":
    build(PIECES)
