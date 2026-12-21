"""The attic, the cellar and the passages, modelled with sand3d (Apache-2.0), one GLB per piece.

blender -b --factory-startup -P art/run_sand3d.py -- art/attic.py <absolute out dir> [piece ...]

The attic: things put away under dust sheets (a wardrobe, a chair, a long mirror), a steamer
trunk, Lena's dressmaker's form, a rocking chair, crates. The cellar: the boiler, the fuse box
with its door hanging open, shelves of preserves, barrels, the steps up to the shop. The
passages: a coat stand hung with coats, the hall table and its telephone, the attic ladder.
Millimetres; fronts face -Y.
"""
import math
import os
import sys

import sand3d as s3d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furniture import faded_fabric, finish, old_wood, tarnished_metal, turned_leg, worn_paint  # noqa: E402
from shop import build, dark_walnut  # noqa: E402


def linen(seed=140):
    weave = s3d.pattern("stripes", (2.5, 1e6)) * 0.5 + s3d.pattern("stripes", (1e6, 2.5)) * 0.5
    mould = s3d.pattern("cells", 30, seed=seed).levels(0.8, 0.95)
    dust = s3d.pattern("perlin", 160, octaves=3, seed=seed + 1)
    return s3d.texture(200, px=512, height=0.08 * weave,
                       color=(0.75 + 0.15 * dust + 0.05 * weave - 0.6 * mould, "#1f1d19", "#4f4b42", "#6c675b"),
                       roughness=(dust, 0.85, 1.0))


def sheet_over(name, stations, folds=40, seed=0):
    """A dust sheet thrown over something: a loft through its outline, hanging folds pushed in."""
    sheet = s3d.loft(name, *stations, tip=("flat", "round"))
    s3d.displace(sheet, folds, 220, seed=seed)
    s3d.displace(sheet, folds * 0.4, 120, noise="ridged", seed=seed + 1)
    return finish(sheet, "fabric", linen(seed=140 + seed))


def sheeted_wardrobe():
    st = [s3d.station(0, 1260, 640, n=3), s3d.station(80, 1200, 600, n=4), s3d.station(1800, 1180, 590, n=5),
          s3d.station(2000, 1200, 620, n=4), s3d.station(2060, 900, 400, n=3)]
    return s3d.group("sheeted_wardrobe", sheet_over("wardrobe_sheet", st, seed=1))


def sheeted_chair():
    """A high-backed chair under a sheet: the back stands up, the seat makes a step, it spills."""
    seat = s3d.loft("chair_seat_sheet", s3d.station(0, 900, 860, n=3), s3d.station(420, 820, 800, n=4),
                    s3d.station(520, 760, 760, n=3), tip=("flat", "flat"))
    s3d.displace(seat, 40, 150, seed=4)
    back = s3d.at(s3d.loft("chair_back_sheet", s3d.station(0, 800, 300, n=3), s3d.station(560, 720, 240, n=3),
                           s3d.station(640, 520, 180, n=2), tip=("flat", "round")), y=280, z=480)
    s3d.displace(back, 30, 120, seed=5)
    g = s3d.group("chair_sheets", seat, back)
    finish(g, "fabric", linen(seed=144))
    return s3d.group("sheeted_chair", g)


def sheeted_mirror():
    """A cheval mirror under a sheet: tall, narrow, a crossbar at the top like shoulders."""
    st = [s3d.station(0, 700, 520, n=3), s3d.station(200, 560, 300, n=3), s3d.station(1500, 560, 200, n=3),
          s3d.station(1700, 640, 180, n=3), s3d.station(1780, 300, 120, n=2)]
    return s3d.group("sheeted_mirror", sheet_over("mirror_sheet", st, folds=30, seed=7))


def steamer_trunk():
    w, d, h = 920, 520, 560
    body = s3d.box("trunk_body", w, d, h - 120)
    s3d.soften(body, 12)
    lid = s3d.at(s3d.loft("trunk_lid", s3d.station(0, w, d, n=5), s3d.station(80, w - 10, d - 10, n=5), s3d.station(120, w - 80, d - 60, n=4), tip=("flat", "flat")), z=h - 120)
    hide = s3d.group("trunk_hide", body, lid)
    finish(hide, "leather", faded_fabric(base="#2f2a22", dark="#0f0d0a", seed=145))
    slats = [s3d.at(s3d.box("trunk_slat", 60, d + 8, h - 110), x=sx * 260) for sx in (-1, 1)]
    bands = [s3d.at(s3d.box("trunk_band", w + 8, d + 8, 40), z=z) for z in (40, h - 170)]
    wood = s3d.group("trunk_wood", *slats, *bands)
    finish(wood, "pine", old_wood(seed=146))
    corners = [s3d.at(s3d.box("trunk_corner", 70, 70, 70), x=sx * (w / 2 - 30), y=sy * (d / 2 - 30), z=z)
               for sx in (-1, 1) for sy in (-1, 1) for z in (0, h - 70)]
    lock = s3d.at(s3d.box("trunk_lock", 90, 20, 110), y=-d / 2 - 8, z=h - 210)
    handles = [s3d.at(s3d.torus("trunk_handle", 140, 18), x=sx * (w / 2 + 8), z=h - 260, ry=90) for sx in (-1, 1)]
    brass = s3d.group("trunk_brass", *corners, lock, *handles)
    finish(brass, "brass", tarnished_metal(seed=147))
    return s3d.group("steamer_trunk", hide, wood, brass)


def dress_form():
    """Lena's dressmaker's form: a headless torso on a turned pole and three splayed feet."""
    torso = s3d.loft("form_torso",
                     s3d.station(0, 300, 230), s3d.station(120, 380, 290), s3d.station(300, 290, 220),
                     s3d.station(470, 340, 250), s3d.station(560, 400, 230), s3d.station(640, 370, 180),
                     s3d.station(700, 140, 120), s3d.station(780, 110, 100), tip=("flat", "flat"))
    torso = s3d.at(torso, z=780)
    cap = s3d.at(s3d.cylinder("neck_cap", 120, 30), z=1560)
    finish(torso, "fabric", linen(seed=148))
    pole = s3d.at(s3d.revolve("form_pole", [(0, 0), (22, 0), (16, 300), (22, 600), (14, 790), (0, 790)]), z=0)
    feet = [s3d.at(s3d.loft("form_foot", s3d.station(0, 50, 40), s3d.station(300, 30, 26), tip=("flat", "round")), z=40, rz=a, ry=78) for a in (0, 120, 240)]
    knob = s3d.at(s3d.sphere("form_knob", 50), z=520)
    wood = s3d.group("form_wood", pole, *feet, knob, cap)
    finish(wood, "walnut", dark_walnut(seed=149, tile=200))
    tape = s3d.at(s3d.wire("tape_measure", s3d.spline([(-200, -60, 1400), (-120, -150, 1420), (0, -160, 1400), (120, -150, 1420), (210, -60, 1380), (240, -40, 1150)]), (16, 2)), z=0)
    s3d.material(tape, "fabric", color="#9a947f")
    return s3d.group("dress_form", torso, wood, tape)


def rocking_chair():
    pts = [(1000 * math.sin(math.radians(-22 + 44 * i / 16)), 1000 - 1000 * math.cos(math.radians(-22 + 44 * i / 16))) for i in range(17)]
    rockers = [s3d.at(s3d.extrude("rocker", s3d.stroke(s3d.spline(pts), 50), 30), y=sy * 230 - 15, rx=90) for sy in (-1, 1)]
    legs = [s3d.at(s3d.cylinder("leg", 40, 400), x=sx * 230, y=sy * 230, z=40) for sx in (-1, 1) for sy in (-1, 1)]
    seat = s3d.at(s3d.box("seat", 520, 500, 40), z=420)
    s3d.soften(seat, 8)
    posts = [s3d.at(s3d.cylinder("back_post", 40, 760), x=-240, y=sy * 230, z=440, ry=-12) for sy in (-1, 1)]
    spindles = [s3d.at(s3d.cylinder("spindle", 20, 560), x=-250, y=-150 + i * 75, z=480, ry=-12) for i in range(5)]
    crest = s3d.at(s3d.box("crest", 60, 520, 90), x=-400, z=1100, ry=-12)
    s3d.soften(crest, 15)
    arms = [s3d.at(s3d.box("arm", 480, 50, 30), x=-20, y=sy * 250, z=640) for sy in (-1, 1)]
    g = s3d.group("rocker_wood", *rockers, *legs, seat, *posts, *spindles, crest, *arms)
    finish(g, "walnut", dark_walnut(seed=150, tile=300))
    shawl = s3d.at(s3d.box("shawl", 30, 500, 420), x=-330, z=780, ry=-14)
    s3d.displace(shawl, 30, 90, seed=9)
    finish(shawl, "fabric", faded_fabric(base="#3d3a34", dark="#14120f", seed=151))
    return s3d.at(s3d.group("rocking_chair", g, shawl), rz=-90)


def crate_stack():
    crates = []
    for i, (x, y, z, rz) in enumerate([(0, 0, 0, 0), (620, 40, 0, 6), (300, 20, 420, -8)]):
        c = s3d.shell(s3d.box("crate", 600, 440, 400), 22, open="top")
        planks = [s3d.at(s3d.box("crate_plank", 604, 444, 18), z=80 + k * 120) for k in range(3)]
        crates.append(s3d.at(s3d.group("crate_%d" % i, c, *planks), x=x, y=y, z=z, rz=rz))
    hatbox = s3d.at(s3d.cylinder("hatbox", 380, 220), x=640, y=40, z=400)
    s3d.soften(hatbox, 6)
    wood = s3d.group("crates", *crates)
    finish(wood, "pine", old_wood(dark="#15100b", mid="#382b1e", light="#5a4632", seed=152))
    hb = s3d.group("hatbox_g", hatbox)
    finish(hb, "fabric", faded_fabric(base="#4b463c", dark="#1a1712", seed=153))
    return s3d.group("crate_stack", wood, hb)


def ladder(length=3300):
    """A wooden loft ladder: two rails and round rungs, iron hooks at the top."""
    rails = [s3d.at(s3d.box("ladder_rail", 70, 34, length), x=sx * 220) for sx in (-1, 1)]
    rungs = [s3d.at(s3d.cylinder("rung", 34, 440), x=-220, z=200 + i * 280, ry=90) for i in range(int((length - 300) / 280) + 1)]
    wood = s3d.group("ladder_wood", *rails, *rungs)
    finish(wood, "pine", old_wood(dark="#17110b", mid="#3d3022", light="#5e4b36", seed=154))
    hooks = [s3d.at(s3d.torus("ladder_hook", 80, 14), x=sx * 220, y=30, z=length, ry=90) for sx in (-1, 1)]
    hg = s3d.group("ladder_hooks", *hooks)
    finish(hg, "painted_metal", tarnished_metal(seed=155))
    return s3d.group("ladder", wood, hg)


def hatch_frame():
    w, d = 900, 700
    sides = [s3d.at(s3d.box("hatch_side", w + 120, 60, 120), y=sy * (d / 2 + 30)) for sy in (-1, 1)]
    sides += [s3d.at(s3d.box("hatch_side", 60, d, 120), x=sx * (w / 2 + 30)) for sx in (-1, 1)]
    lid = s3d.at(s3d.box("hatch_lid", w, 30, d), x=0, y=d / 2 + 60, z=120)
    g = s3d.group("hatch_wood", *sides, lid)
    finish(g, "pine", old_wood(dark="#17110b", mid="#3d3022", light="#5e4b36", seed=156))
    return s3d.group("hatch_frame", g)


# ---- the cellar -------------------------------------------------------------------------------

def rusty(seed=160):
    rust = s3d.pattern("turbulence", 40, octaves=3, seed=seed)
    flake = s3d.pattern("cells", 20, seed=seed + 1).levels(0.7, 0.9)
    return s3d.texture(300, px=512, height=0.3 * rust - 0.2 * flake,
                       color=(0.3 + 0.4 * rust + 0.3 * flake, "#0f0d0b", "#2e2620", "#4d3f33", "#5c5850"),
                       roughness=(rust, 0.5, 0.95))


def boiler():
    """The coal boiler: a riveted drum on a firebox, its door ajar, pipes up into the dark."""
    drum = s3d.at(s3d.revolve("drum", [(0, 0), (430, 0), (450, 30), (450, 1250), (420, 1320), (200, 1400), (0, 1420)]), z=420)
    firebox = s3d.box("firebox", 1000, 1000, 440)
    s3d.pocket(firebox, s3d.rect(380, 260, r=20), depth=30, on=firebox.face("-Y").move(y=200))
    rivets = [s3d.at(s3d.sphere("rivet", 22), on=f) for z in (520, 1000, 1500) for f in s3d.ring(24, 452, on=s3d.Frame(origin=(0, 0, z)))]
    door = s3d.at(s3d.box("fire_door", 380, 30, 260), x=-260, y=-640, z=70, rz=-40)
    pipes = [s3d.at(s3d.cylinder("flue", 220, 1100), z=1800),
             s3d.wire("pipe_run", [(300, 0, 1500), (300, 0, 2050), (900, 0, 2050)], 110, fillet=150),
             s3d.wire("pipe_run", [(-300, 200, 1300), (-600, 200, 1300), (-600, 200, 2050), (-1400, 200, 2050)], 90, fillet=120)]
    gauge = s3d.at(s3d.cylinder("gauge", 160, 60), y=-470, z=1400, rx=90)
    iron = s3d.group("boiler_iron", drum, firebox, *rivets, door, *pipes, gauge)
    finish(iron, "painted_metal", rusty())
    face = s3d.at(s3d.cylinder("gauge_face", 130, 4), y=-532, z=1400, rx=90)
    s3d.material(face, "ceramic", color="#8b877b")
    return s3d.group("boiler", iron, face)


def fuse_box():
    """The fuse board: a tin cabinet with its door hanging open, porcelain fuses, a big switch."""
    w, d, h = 520, 180, 680
    box = s3d.shell(s3d.box("fuse_cabinet", w, d, h), 10, open="-Y")
    door = s3d.at(s3d.box("fuse_door", w, 14, h), x=-w - 14, y=-d / 2 - 40, rz=-14)
    tin = s3d.group("fuse_tin", box, door)
    finish(tin, "painted_metal", worn_paint(base="#33342f", under="#121310", tile=200, seed=161))
    holders = [s3d.at(s3d.box("fuse_holder", 70, 60, 120), x=-150 + c * 100, y=-10, z=120 + r * 200) for r in range(3) for c in range(4) if (r, c) != (1, 2)]
    hg = s3d.group("fuse_holders", *holders)
    finish(hg, "ceramic", worn_paint(base="#9a968a", under="#3a3830", tile=80, seed=162))
    lever_box = s3d.at(s3d.box("switch_box", 140, 120, 260), x=w / 2 + 90, z=300)
    lever = s3d.at(s3d.cylinder("switch_lever", 24, 220), x=w / 2 + 90, y=-80, z=420, rx=-60)
    grip = s3d.at(s3d.sphere("switch_grip", 50), x=w / 2 + 90, y=-270, z=530)
    sw = s3d.group("switch", lever_box, lever, grip)
    finish(sw, "painted_metal", tarnished_metal(seed=163))
    conduit = s3d.at(s3d.cylinder("conduit", 40, 1400), x=-120, y=40, z=h)
    s3d.material(conduit, "painted_metal", color="#2a2a28")
    return s3d.group("fuse_box", tin, hg, sw, conduit)


def preserve_shelves():
    """Rough cellar shelves of preserving jars, one jar fallen and broken on the floor."""
    w, d, h = 1800, 420, 1900
    uprights = [s3d.at(s3d.box("upright", 60, 60, h), x=sx * (w / 2 - 30), y=sy * (d / 2 - 30)) for sx in (-1, 0, 1) for sy in (-1, 1)]
    boards = [s3d.at(s3d.box("board", w, d, 30), z=z) for z in (150, 600, 1050, 1500)]
    wood = s3d.group("cellar_wood", *uprights, *boards)
    finish(wood, "pine", old_wood(dark="#0f0c08", mid="#2a2118", light="#423528", seed=164))
    jars, lids = [], []
    for row, z in enumerate((180, 630, 1080, 1530)):
        for k in range(9):
            if (row * 9 + k) % 5 == 3:
                continue
            x = -w / 2 + 110 + k * 195
            hj = 180 + (k % 3) * 40
            jars.append(s3d.at(s3d.revolve("jar", [(0, 0), (60, 0), (64, 10), (64, hj - 30), (50, hj - 10), (50, hj), (0, hj)]), x=x, y=(k % 2) * 60 - 30, z=z))
            lids.append(s3d.at(s3d.cylinder("jar_lid", 104, 20), x=x, y=(k % 2) * 60 - 30, z=z + hj))
    jg = s3d.group("jars", *jars)
    s3d.material(jg, "glass", color="#4a4630")
    lg = s3d.group("jar_lids", *lids)
    finish(lg, "painted_metal", tarnished_metal(seed=165))
    shards = [s3d.at(s3d.box("shard", 40 + i * 6, 30, 3), x=300 + i * 70, y=-380 - (i % 2) * 60, rz=i * 37) for i in range(5)]
    sg = s3d.group("shards", *shards)
    s3d.material(sg, "glass", color="#4a4630")
    return s3d.group("preserve_shelves", wood, jg, lg, sg)


def barrel():
    st = [s3d.station(0, 520, 520), s3d.station(400, 600, 600), s3d.station(800, 520, 520)]
    staves = s3d.loft("barrel_staves", *st, tip=("flat", "flat"))
    finish(staves, "pine", old_wood(dark="#120d09", mid="#2e2219", light="#4a3828", seed=166, tile=300))
    hoops = [s3d.at(s3d.torus("hoop", 540 + (40 if 0.2 < z / 800 < 0.8 else 0), 14), z=z) for z in (60, 240, 560, 740)]
    hg = s3d.group("hoops", *hoops)
    finish(hg, "painted_metal", rusty(seed=167))
    return s3d.group("barrel", staves, hg)


def cellar_steps():
    """Open wooden steps from the cellar floor up to the trap in the shop floor: 3.2 m, steep."""
    rise, run, w = 3200, 2600, 800
    n = 14
    angle = math.degrees(math.atan2(rise, run))
    length = math.hypot(rise, run)
    stringers = [s3d.at(s3d.box("stringer", 50, 260, length), x=sx * (w / 2), y=-run / 2, rx=-(90 - angle), z=0) for sx in (-1, 1)]
    treads = [s3d.at(s3d.box("tread", w - 50, 230, 34), y=-run / 2 + (i + 0.5) * run / n, z=(i + 1) * rise / n - 34) for i in range(n)]
    for t in treads:
        s3d.soften(t, 4)
    rail = s3d.at(s3d.box("hand_rope", 30, 30, length * 0.9), x=w / 2 + 120, y=-run / 2 + 100, z=900, rx=-(90 - angle))
    wood = s3d.group("steps_wood", *stringers, *treads, rail)
    finish(wood, "pine", old_wood(dark="#100c08", mid="#2b2119", light="#463628", seed=168))
    return s3d.group("cellar_steps", wood)


# ---- the passages -----------------------------------------------------------------------------

def coat_stand():
    """A bentwood coat stand hung with two long coats and a hat: a person, from the doorway."""
    pole = s3d.revolve("stand_pole", [(0, 0), (30, 0), (24, 1700), (40, 1760), (0, 1800)])
    feet = [s3d.wire("stand_foot", s3d.spline([(0, 0, 300), (180 * math.cos(a), 180 * math.sin(a), 120), (300 * math.cos(a), 300 * math.sin(a), 0)]), 30) for a in (0.3, 2.4, 4.5)]
    hooks = [s3d.wire("stand_hook", s3d.spline([(0, 0, 1650), (130 * math.cos(a), 130 * math.sin(a), 1700), (160 * math.cos(a), 160 * math.sin(a), 1620)]), 18) for a in (0.0, 1.57, 3.14, 4.71)]
    wood = s3d.group("stand_wood", pole, *feet, *hooks)
    finish(wood, "walnut", dark_walnut(seed=170, tile=200))
    coat = s3d.loft("long_coat", s3d.station(0, 520, 260, n=3), s3d.station(500, 470, 230), s3d.station(900, 430, 200),
                    s3d.station(1180, 460, 220), s3d.station(1260, 200, 140), tip=("flat", "round"))
    s3d.displace(coat, 22, 120, seed=11)
    coat = s3d.at(coat, x=40, y=-60, z=420, rz=8)
    coat2 = s3d.loft("short_coat", s3d.station(0, 460, 220, n=3), s3d.station(500, 420, 200), s3d.station(780, 440, 200), s3d.station(860, 180, 120), tip=("flat", "round"))
    s3d.displace(coat2, 18, 100, seed=12)
    coat2 = s3d.at(coat2, x=-60, y=80, z=780, rz=-70)
    coats = s3d.group("coats", coat, coat2)
    finish(coats, "fabric", faded_fabric(base="#2a2926", dark="#0c0c0b", seed=171))
    hat = s3d.at(s3d.revolve("hat", [(0, 0), (190, 0), (190, 10), (110, 20), (100, 130), (0, 140)]), x=10, y=-20, z=1760, rx=-8)
    finish(hat, "fabric", faded_fabric(base="#22211e", dark="#0a0a09", seed=172))
    return s3d.group("coat_stand", wood, coats, hat)


def hall_table():
    """A half-moon hall table with the telephone, a dish for keys, a letter never opened."""
    pts = [(-500, 0)] + [(500 * math.cos(math.pi - math.pi * i / 20), -320 * math.sin(math.pi * i / 20)) for i in range(1, 20)] + [(500, 0)]
    top = s3d.at(s3d.extrude("demilune_top", s3d.poly(pts), 30), z=780)
    s3d.chamfer(top, 5)
    legs = [s3d.at(turned_leg("leg", 780, 44), x=x, y=y) for x, y in ((-440, -30), (440, -30), (-200, -250), (200, -250))]
    wood = s3d.group("table_wood", top, *legs)
    finish(wood, "walnut", dark_walnut(seed=173, tile=300))
    base = s3d.at(s3d.wedge("phone_base", 200, 220, 110, top=130), x=-180, y=-130, z=810)
    s3d.soften(base, 20)
    handset = s3d.at(s3d.loft("handset", s3d.station(0, 60, 50), s3d.station(40, 40, 36), s3d.station(180, 40, 36), s3d.station(220, 60, 50), tip=("round", "round")), x=-280, y=-130, z=950, ry=90)
    cradle = [s3d.at(s3d.box("cradle", 20, 60, 40), x=-180 + sx * 80, y=-130, z=915) for sx in (-1, 1)]
    dial = s3d.at(s3d.cylinder("phone_dial", 110, 10), x=-180, y=-230, z=870, rx=55)
    phone = s3d.group("telephone", base, handset, *cradle, dial)
    s3d.material(phone, "glossy_plastic", color="#0d0d0d")
    cg = s3d.at(s3d.wire("phone_cord", s3d.helix(30, 14, 300), 8), x=-60, y=-130, z=830, ry=90)
    s3d.material(cg, "rubber", color="#0d0d0d")
    letter = s3d.at(s3d.box("letter", 220, 110, 3), x=180, y=-140, z=810, rz=-12)
    s3d.material(letter, "fabric", color="#8d8878")
    dish = s3d.at(s3d.revolve("key_dish", [(0, 0), (50, 0), (90, 25), (92, 30), (0, 12)]), x=300, y=-90, z=810)
    finish(dish, "brass", tarnished_metal(seed=174))
    return s3d.group("hall_table", wood, phone, cg, letter, dish)


def runner_rug():
    rug = s3d.box("runner", 900, 3600, 10)
    s3d.soften(rug, 3)
    border = s3d.pattern("stripes", (1e6, 60)).warp(s3d.pattern("perlin", 200), 10)
    motif = s3d.pattern("cells", 120, seed=4).levels(0.5, 0.8)
    wear = s3d.pattern("perlin", 300, octaves=3, seed=5)
    skin = s3d.texture(600, px=512, height=0.1 * motif,
                       color=(0.3 + 0.25 * motif + 0.15 * border + 0.3 * wear, "#121110", "#2a2724", "#46413a"),
                       roughness=(wear, 0.85, 1.0))
    return finish(rug, "fabric", skin)


PIECES = {
    "sheeted_wardrobe": sheeted_wardrobe,
    "sheeted_chair": sheeted_chair,
    "sheeted_mirror": sheeted_mirror,
    "steamer_trunk": steamer_trunk,
    "dress_form": dress_form,
    "rocking_chair": rocking_chair,
    "crate_stack": crate_stack,
    "ladder": ladder,
    "hatch_frame": hatch_frame,
    "boiler": boiler,
    "fuse_box": fuse_box,
    "preserve_shelves": preserve_shelves,
    "barrel": barrel,
    "cellar_steps": cellar_steps,
    "coat_stand": coat_stand,
    "hall_table": hall_table,
    "runner_rug": runner_rug,
}


if __name__ == "__main__":
    build(PIECES)
