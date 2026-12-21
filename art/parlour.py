"""The parlour and the dining room, modelled with sand3d (Apache-2.0), one GLB per piece.

blender -b --factory-startup -P art/run_sand3d.py -- art/parlour.py <absolute out dir> [piece ...]

The parlour: a fireplace gone cold under the family portrait, a standard lamp with a scorched
shade, a pedestal tea table with the cups still on it, the wireless set in its cabinet. The
dining room: places laid for a supper nobody ate, a tureen, candlesticks burnt down, the
chandelier. Millimetres; fronts face -Y.
"""
import math
import os
import sys

import sand3d as s3d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furniture import faded_fabric, finish, old_wood, tarnished_metal, turned_leg, worn_paint  # noqa: E402
from shop import build, dark_walnut  # noqa: E402


def marble(seed=90):
    veins = s3d.pattern("ridged", 140, octaves=3, seed=seed).warp(s3d.pattern("perlin", 90, seed=seed + 1), 40)
    cloud = s3d.pattern("perlin", 220, octaves=3, seed=seed + 2)
    return s3d.texture(500, px=512, height=0.03 * veins,
                       color=(0.55 + 0.25 * cloud - 0.5 * veins.levels(0.6, 0.95), "#2a2925", "#6b6860", "#8d8a80"),
                       roughness=(cloud, 0.35, 0.6))


def soot(seed=91):
    grain = s3d.pattern("turbulence", 60, octaves=3, seed=seed)
    return s3d.texture(300, px=256, height=0.2 * grain,
                       color=(0.4 * grain, "#060606", "#1a1918", "#2c2a27"),
                       roughness=(grain, 0.8, 1.0))


def china(seed=92):
    craze = s3d.pattern("creases", 30, seed=seed).levels(0.8, 0.97)
    tone = s3d.pattern("perlin", 80, seed=seed + 1)
    return s3d.texture(120, px=256, height=-0.05 * craze,
                       color=(0.8 + 0.15 * tone - 0.6 * craze, "#3b3933", "#a29e92", "#c4c0b3"),
                       roughness=(craze, 0.25, 0.6))


def fireplace():
    """A marble surround with a deep mantel shelf, a cast-iron insert and a grate of dead coals."""
    w, h, d = 1600, 1150, 340
    pilasters = [s3d.at(s3d.box("pilaster", 260, d - 40, h - 80), x=sx * (w / 2 - 130), y=0) for sx in (-1, 1)]
    for p in pilasters:
        s3d.chamfer(p, 10)
    frieze = s3d.at(s3d.box("frieze", w - 260, d - 60, 240), z=h - 320)
    shelf = s3d.at(s3d.box("mantel_shelf", w + 120, d + 60, 60), y=-20, z=h - 80)
    s3d.chamfer(shelf, 14)
    capitals = [s3d.at(s3d.box("capital", 300, d - 20, 70), x=sx * (w / 2 - 130), z=h - 150) for sx in (-1, 1)]
    stone = s3d.group("surround", *pilasters, frieze, shelf, *capitals)
    finish(stone, "marble", marble())
    # The cast-iron insert: an arched band round the opening, side plates, a sooty firebox.
    arch = [(-430, 0), (-430, 520)] + [(430 * math.cos(math.pi - math.pi * i / 16), 520 + 260 * math.sin(math.pi - math.pi * i / 16)) for i in range(1, 16)] + [(430, 520), (430, 0)]
    band = s3d.at(s3d.extrude("insert_arch", s3d.stroke(s3d.spline(arch), 70), 50), y=-120, rx=90)
    plates = [s3d.at(s3d.box("insert_plate", 120, 50, h - 320), x=sx * 530, y=-95) for sx in (-1, 1)]
    head = s3d.at(s3d.box("insert_head", w - 520, 50, 120), y=-95, z=h - 440)
    back = s3d.at(s3d.box("firebox_back", 900, 40, 800), y=330)
    sides = [s3d.at(s3d.box("firebox_side", 40, 420, 800), x=sx * 450, y=120) for sx in (-1, 1)]
    top = s3d.at(s3d.box("firebox_top", 900, 420, 40), y=120, z=800)
    insert = s3d.group("insert", band, *plates, head)
    box = s3d.group("firebox", back, *sides, top)
    hearth = s3d.at(s3d.box("hearth", w + 200, 500, 40), y=-d / 2 - 180)
    s3d.chamfer(hearth, 6)
    iron = s3d.group("iron", insert, box)
    finish(iron, "painted_metal", soot())
    finish(hearth, "marble", marble(seed=93))
    bars = [s3d.at(s3d.cylinder("grate_bar", 18, 560), x=-280, y=60 - i * 40, z=120 + i * 10, ry=90) for i in range(5)]
    grate_legs = [s3d.at(s3d.box("grate_leg", 24, 24, 130), x=sx * 260, y=-60) for sx in (-1, 1)]
    coals = [s3d.at(s3d.sphere("coal", 60 + (i * 37) % 50), x=-220 + (i * 61) % 440, y=-40 + (i * 29) % 100, z=150 + (i % 3) * 25) for i in range(14)]
    grate = s3d.group("grate", *bars, *grate_legs, *coals)
    finish(grate, "painted_metal", soot(seed=94))
    irons_stand = s3d.at(s3d.cylinder("irons_post", 20, 640), x=w / 2 + 200, y=-260)
    irons_base = s3d.at(s3d.cylinder("irons_base", 200, 20), x=w / 2 + 200, y=-260)
    poker = s3d.at(s3d.cylinder("poker", 14, 680), x=w / 2 + 230, y=-280, z=20, rx=4)
    shovel = s3d.at(s3d.box("shovel", 110, 12, 160), x=w / 2 + 170, y=-240, z=20, rx=-4)
    tools = s3d.group("fire_irons", irons_stand, irons_base, poker, shovel)
    finish(tools, "brass", tarnished_metal(seed=95))
    return s3d.group("fireplace", stone, iron, hearth, grate, tools)


def standard_lamp():
    """A standard lamp: turned column, three-footed base, a pleated shade knocked askew."""
    base = s3d.revolve("lamp_base", [(0, 0), (160, 0), (150, 30), (60, 60), (40, 120), (0, 120)])
    column = s3d.at(s3d.revolve("lamp_column", [(0, 0), (22, 0), (18, 400), (26, 440), (16, 900), (22, 1300), (14, 1420), (0, 1420)]), z=120)
    wood = s3d.group("lamp_wood", base, column)
    finish(wood, "walnut", dark_walnut(seed=96, tile=200))
    shade = s3d.loft("lamp_shade", s3d.station(0, 480, 480, n=2), s3d.station(320, 300, 300, n=2), tip=("flat", "flat"))
    shade = s3d.shell(shade, 4, open="start end")
    s3d.displace(shade, 6, 90, seed=3)
    shade = s3d.at(shade, x=30, z=1390, ry=9)
    pleat = s3d.pattern("stripes", (14, 1e6)).warp(s3d.pattern("perlin", 60), 2)
    burn = s3d.pattern("perlin", 90, octaves=3, seed=5)
    finish(shade, "fabric", s3d.texture(200, px=256, height=0.2 * pleat,
                                        color=(0.65 + 0.2 * pleat - 0.5 * burn.levels(0.7, 0.9), "#1d1a16", "#6f6a5e", "#9d978a"),
                                        roughness=(pleat, 0.85, 1.0)))
    return s3d.group("standard_lamp", wood, shade)


def cup_and_saucer(name, x, y, z, turn=0):
    saucer = s3d.at(s3d.revolve("saucer", [(0, 0), (40, 0), (70, 10), (72, 14), (0, 8)]), x=x, y=y, z=z)
    cup = s3d.revolve("cup", [(0, 0), (30, 0), (42, 20), (46, 62), (43, 62), (39, 22), (0, 6)])
    handle = s3d.at(s3d.torus("cup_handle", 36, 8), x=48, z=38, rx=90)
    cup = s3d.at(s3d.group(name, cup, handle), x=x, y=y, z=z + 10, rz=turn)
    return [saucer, cup]


def tea_table():
    """A round pedestal table with tea laid out: pot, two cups, one knocked over."""
    top = s3d.at(s3d.cylinder("table_top", 620, 30), z=560)
    s3d.chamfer(top, 6)
    column = s3d.at(s3d.revolve("pedestal", [(0, 0), (50, 0), (36, 80), (60, 200), (30, 320), (40, 420), (0, 420)]), z=140)
    feet = [s3d.at(s3d.loft("tripod_foot", s3d.station(0, 60, 40), s3d.station(200, 40, 30), s3d.station(320, 30, 20), tip=("flat", "round")),
                   z=150, rz=a, ry=72) for a in (0, 120, 240)]
    wood = s3d.group("tea_wood", top, column, *feet)
    finish(wood, "walnut", dark_walnut(seed=97, tile=300))
    pot = s3d.at(s3d.revolve("teapot", [(0, 0), (70, 0), (95, 50), (90, 110), (60, 140), (30, 150), (0, 150)]), x=-80, y=40, z=590)
    spout = s3d.at(s3d.wire("spout", [(80, 0, 40), (130, 0, 80), (160, 0, 140)], 16), x=-80, y=40, z=590)
    lid = s3d.at(s3d.sphere("lid_knob", 24), x=-80, y=40, z=745)
    ware = [pot, spout, lid] + cup_and_saucer("cup", 140, -90, 590, 30)
    tipped = s3d.at(s3d.revolve("cup", [(0, 0), (30, 0), (42, 20), (46, 62), (43, 62), (39, 22), (0, 6)]), x=60, y=170, z=615, rx=90, rz=40)
    ware.append(tipped)
    g = s3d.group("tea_set", *ware)
    finish(g, "ceramic", china())
    return s3d.group("tea_table", wood, g)


def wireless():
    """The wireless set: a walnut cabinet on short legs, cloth grille, a glowing dial gone dark."""
    w, d, h = 760, 380, 860
    body = s3d.box("radio_body", w, d, h - 160)
    s3d.pocket(body, s3d.rect(520, 360, r=60), depth=14, on=body.face("-Y").move(y=380))
    s3d.pocket(body, s3d.rect(420, 70, r=20), depth=10, on=body.face("-Y").move(y=130))
    s3d.soften(body, 16)
    body = s3d.at(body, z=160)
    legs = [s3d.at(s3d.cone("radio_leg", 50, 160, d2=30), x=sx * (w / 2 - 60), y=sy * (d / 2 - 60)) for sx in (-1, 1) for sy in (-1, 1)]
    slats = [s3d.at(s3d.box("grille_slat", 14, 10, 340), x=-210 + i * 42, y=-d / 2 + 10, z=360) for i in range(11)]
    wood = s3d.group("radio_wood", body, *legs, *slats)
    finish(wood, "walnut", dark_walnut(seed=98, tile=300))
    cloth = s3d.at(s3d.box("grille_cloth", 500, 4, 340), y=-d / 2 + 18, z=360)
    finish(cloth, "fabric", faded_fabric(base="#4a463d", dark="#1a1813", seed=99))
    knobs = [s3d.at(s3d.cylinder("radio_knob", 50, 26), x=x, y=-d / 2 + 2, z=230, rx=90) for x in (-280, 280)]
    dial = s3d.at(s3d.box("radio_dial", 400, 4, 56), y=-d / 2 + 12, z=255)
    s3d.material(dial, "glass", color="#9a9580")
    kg = s3d.group("radio_knobs", *knobs)
    finish(kg, "brass", tarnished_metal(seed=100))
    return s3d.group("wireless", wood, cloth, kg, dial)


def place_setting():
    """One place laid for supper: dinner plate, side plate, knife, fork, spoon, goblet, napkin."""
    plate = s3d.revolve("plate", [(0, 0), (80, 0), (100, 6), (128, 18), (130, 22), (0, 10)])
    side = s3d.at(s3d.revolve("side_plate", [(0, 0), (45, 0), (60, 4), (78, 12), (80, 15), (0, 7)]), x=-230, y=150)
    china_g = s3d.group("china", plate, side)
    finish(china_g, "ceramic", china(seed=101))
    knife = s3d.at(s3d.box("knife", 18, 220, 4), x=170, y=0)
    fork = s3d.at(s3d.box("fork", 20, 200, 4), x=-170, y=0)
    tines = [s3d.at(s3d.box("tine", 3, 50, 3), x=-176 + i * 4, y=-110) for i in range(4)]
    spoon = s3d.at(s3d.box("spoon_stem", 12, 160, 4), x=210, y=10)
    bowl = s3d.at(s3d.sphere("spoon_bowl", 40), x=210, y=-90, z=-12)
    s3d.scale(bowl, (0.8, 1.2, 0.35))
    goblet = s3d.at(s3d.revolve("goblet", [(0, 0), (40, 0), (40, 4), (8, 12), (6, 90), (34, 110), (40, 170), (37, 170), (30, 112), (0, 104)]), x=170, y=170)
    silver = s3d.group("silver", knife, fork, *tines, spoon, bowl, goblet)
    finish(silver, "steel", tarnished_metal(seed=102))
    napkin = s3d.at(s3d.wedge("napkin", 140, 110, 120, top=20), x=0, y=0, z=20, rz=30)
    s3d.soften(napkin, 10)
    finish(napkin, "fabric", faded_fabric(base="#8b877c", dark="#3a372f", tile=120, seed=103))
    return s3d.group("place_setting", china_g, silver, napkin)


def candlestick():
    stick = s3d.revolve("candlestick", [(0, 0), (70, 0), (70, 12), (30, 30), (18, 60), (26, 110), (14, 220), (30, 250), (32, 270), (0, 270)])
    finish(stick, "brass", tarnished_metal(seed=104))
    candle = s3d.at(s3d.cylinder("candle", 34, 90), z=270)
    drips = [s3d.at(s3d.wire("drip", [(17, 0, 80), (19, 0, 40), (18, 0, 15)], 7), z=270, rz=a) for a in (20, 140, 250)]
    pool = s3d.at(s3d.cylinder("wax_pool", 60, 6), z=268)
    wax = s3d.group("wax", candle, *drips, pool)
    s3d.material(wax, "plastic", color="#8f8a7c", roughness=0.7)
    return s3d.group("candlestick", stick, wax)


def tureen():
    body = s3d.revolve("tureen", [(0, 0), (90, 0), (100, 30), (160, 70), (170, 150), (150, 190), (0, 190)])
    lid = s3d.at(s3d.revolve("tureen_lid", [(0, 0), (155, 0), (140, 40), (60, 80), (30, 90), (36, 120), (0, 125)]), z=190, rx=6)
    handles = [s3d.at(s3d.torus("tureen_handle", 60, 14), x=sx * 180, z=130, ry=90) for sx in (-1, 1)]
    ladle = s3d.at(s3d.cylinder("ladle", 16, 300), x=60, y=30, z=210, ry=30)
    g = s3d.group("tureen", body, lid, *handles)
    finish(g, "ceramic", china(seed=105))
    lg = s3d.group("ladle_g", ladle)
    finish(lg, "steel", tarnished_metal(seed=106))
    return s3d.group("tureen_set", g, lg)


def chandelier():
    """A brass chandelier hanging on its chain: six scrolled arms, candle sleeves, a few crystals."""
    rod = s3d.at(s3d.cylinder("chain_rod", 16, 500), z=0)
    canopy = s3d.at(s3d.dome("ceiling_rose", 140, 50), z=500, rx=180)
    body = s3d.at(s3d.revolve("chandelier_body", [(0, 0), (20, 0), (70, 40), (90, 90), (60, 140), (30, 220), (20, 260), (0, 260)]), z=-260)
    arms = []
    for k in range(6):
        a = math.radians(60 * k)
        pts = [(0, 0, -150), (180 * math.cos(a), 180 * math.sin(a), -230), (360 * math.cos(a), 360 * math.sin(a), -160), (420 * math.cos(a), 420 * math.sin(a), -60)]
        arms.append(s3d.wire("arm", s3d.spline(pts), 18))
        arms.append(s3d.at(s3d.revolve("cup", [(0, 0), (20, 0), (50, 30), (52, 36), (0, 30)]), x=420 * math.cos(a), y=420 * math.sin(a), z=-60))
    metal = s3d.group("chandelier_brass", rod, canopy, body, *arms)
    finish(metal, "brass", tarnished_metal(seed=107))
    sleeves = [s3d.at(s3d.cylinder("sleeve", 30, 110), x=420 * math.cos(math.radians(60 * k)), y=420 * math.sin(math.radians(60 * k)), z=-30) for k in range(6)]
    sg = s3d.group("sleeves", *sleeves)
    s3d.material(sg, "plastic", color="#8f8a7c", roughness=0.7)
    drops = [s3d.at(s3d.cone("crystal", 24, 60), x=300 * math.cos(math.radians(60 * k + 30)), y=300 * math.sin(math.radians(60 * k + 30)), z=-290, rx=180) for k in range(6)]
    dg = s3d.group("crystals", *drops)
    s3d.material(dg, "glass")
    return s3d.group("chandelier", metal, sg, dg)


PIECES = {
    "fireplace": fireplace,
    "standard_lamp": standard_lamp,
    "tea_table": tea_table,
    "wireless": wireless,
    "place_setting": place_setting,
    "candlestick": candlestick,
    "tureen": tureen,
    "chandelier": chandelier,
}


if __name__ == "__main__":
    build(PIECES)
