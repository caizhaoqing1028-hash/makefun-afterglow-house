"""The clock shop's fittings, modelled with sand3d (Apache-2.0), one GLB per piece.

blender -b --factory-startup -P art/run_sand3d.py -- art/shop.py <absolute out dir> [piece ...]

Aurel Merrow's shop at the front of the house: a glass-topped counter with pocket watches on
velvet, his watchmaker's bench with a clock movement half taken apart under the lamp, wall
clocks and a regulator whose pendulum the game swings, mantel clocks on dark shelves, and the
trapdoor to the cellar. Clock faces and hands are left off: the game lays them on and stops
them one by one. Millimetres throughout; fronts face -Y.
"""
import math
import os
import sys

import sand3d as s3d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furniture import faded_fabric, finish, old_wood, tarnished_metal, turned_leg, worn_paint  # noqa: E402


def dark_walnut(seed=60, tile=420):
    return old_wood(dark="#0e0805", mid="#2a1c12", light="#463222", tile=tile, seed=seed)


def velvet(seed=61):
    nap = s3d.pattern("perlin", 25, octaves=2, seed=seed)
    wear = s3d.pattern("perlin", 120, octaves=3, seed=seed + 1)
    return s3d.texture(160, px=256, height=0.05 * nap,
                       color=(0.3 + 0.4 * nap + 0.3 * wear, "#0c0d0d", "#232624", "#3a3d39"),
                       roughness=(nap, 0.85, 1.0))


def shop_counter():
    """A long counter: panelled front, a velvet tray of pocket watches under a glass case."""
    w, d, h = 1900, 600, 900
    body = s3d.box("counter_body", w - 40, d - 60, h - 100)
    for i in range(3):
        x = -w / 3 + i * w / 3
        s3d.pocket(body, s3d.rect(w / 3 - 140, h - 330, r=10), depth=10, on=body.face("-Y").move(x=x, y=(h - 100) / 2))
    body = s3d.at(body, z=100)
    plinth = s3d.box("plinth", w, d - 30, 100)
    top = s3d.at(s3d.box("counter_top", w + 30, d + 20, 40), z=h)
    s3d.chamfer(top, 8)
    rail_z = h + 40
    posts = [s3d.at(s3d.box("case_post", 22, 22, 230), x=sx * (w / 2 - 20), y=sy * (d / 2 - 20), z=rail_z) for sx in (-1, 1) for sy in (-1, 1)]
    rails = [s3d.at(s3d.box("case_rail", w - 20, 22, 22), y=sy * (d / 2 - 20), z=rail_z + 230) for sy in (-1, 1)]
    rails += [s3d.at(s3d.box("case_rail", 22, d - 20, 22), x=sx * (w / 2 - 20), z=rail_z + 230) for sx in (-1, 1)]
    wood = s3d.group("counter_wood", body, plinth, top, *posts, *rails)
    finish(wood, "walnut", dark_walnut())
    tray = s3d.at(s3d.box("velvet_tray", w - 120, d - 120, 16), z=rail_z)
    finish(tray, "velvet", velvet())
    watches = []
    for i in range(9):
        x = -w / 2 + 170 + i * (w - 340) / 8
        y = (-1) ** i * 90
        case = s3d.at(s3d.cylinder("watch_case", 52 + (i % 3) * 6, 12), x=x, y=y, z=rail_z + 16)
        bow = s3d.at(s3d.torus("watch_bow", 20, 4), x=x, y=y + 34, z=rail_z + 22)
        watches += [case, bow]
    chain = s3d.at(s3d.wire("watch_chain", [(0, 0, 0), (60, 30, 0), (130, 10, 0), (200, 60, 0)], 4), x=-w / 2 + 200, y=-40, z=rail_z + 20)
    metal = s3d.group("watches", *watches, chain)
    finish(metal, "brass", tarnished_metal(seed=62))
    glass = s3d.at(s3d.box("case_glass", w - 60, d - 60, 210), z=rail_z + 18)
    s3d.material(glass, "glass")
    ledger = s3d.at(s3d.box("ledger", 300, 220, 34), x=w / 2 - 260, y=-60, z=h + 40, rz=-8)
    s3d.soften(ledger, 4)
    finish(ledger, "leather", faded_fabric(base="#3a3631", dark="#141210", seed=63))
    bell = s3d.at(s3d.revolve("counter_bell", [(0, 0), (40, 0), (40, 6), (34, 10), (30, 30), (12, 46), (4, 58), (0, 60)]), x=w / 2 - 520, y=-170, z=h + 40)
    finish(bell, "brass", tarnished_metal(seed=64))
    return s3d.group("shop_counter", wood, tray, metal, glass, ledger, bell)


def clock_movement():
    """A clock's works taken apart: two plates on pillars, gears between and beside them."""
    parts = []
    for z in (0, 60):
        plate = s3d.at(s3d.extrude("plate", s3d.rect(160, 130, r=20), 4), z=z)
        s3d.hole(plate, 8, on=[(-40, 20), (30, -25), (10, 40)])
        parts.append(plate)
    parts += [s3d.at(s3d.cylinder("pillar", 8, 60), x=sx * 65, y=sy * 50) for sx in (-1, 1) for sy in (-1, 1)]
    parts.append(s3d.at(s3d.gear("great_wheel", 64, 1.6, 4, bore=6), x=-10, y=5, z=20))
    parts.append(s3d.at(s3d.gear("third_wheel", 40, 1.2, 3, bore=4), x=40, y=-30, z=35))
    loose = [s3d.at(s3d.gear("loose_wheel", 48, 1.3, 3, bore=5), x=150, y=-40, z=-60 + i * 4, rz=i * 20) for i in range(2)]
    loose.append(s3d.at(s3d.gear("escape_wheel", 30, 1.0, 3, bore=3), x=120, y=70, z=-60))
    return parts + loose


def watch_bench():
    """The watchmaker's bench: high top, a back of tiny drawers, a lamp bent over the work."""
    w, d, h = 1300, 600, 950
    top = s3d.at(s3d.box("bench_top", w, d, 40), z=h - 40)
    s3d.chamfer(top, 6)
    legs = [s3d.at(s3d.box("bench_leg", 60, 60, h - 40), x=sx * (w / 2 - 50), y=sy * (d / 2 - 50)) for sx in (-1, 1) for sy in (-1, 1)]
    stretcher = s3d.at(s3d.box("stretcher", w - 100, 40, 50), y=d / 2 - 50, z=200)
    riser = s3d.box("drawer_riser", w, 220, 380)
    for row in range(3):
        for col in range(6):
            x = -w / 2 + w / 12 + col * w / 6
            s3d.pocket(riser, s3d.rect(w / 6 - 40, 90, r=4), depth=6, on=riser.face("-Y").move(x=x, y=60 + row * 120))
    riser = s3d.at(riser, y=d / 2 - 110, z=h)
    wood = s3d.group("bench_wood", top, *legs, stretcher, riser)
    finish(wood, "walnut", dark_walnut(seed=65))
    pulls = [s3d.at(s3d.sphere("drawer_pull", 16), x=-w / 2 + w / 12 + c * w / 6, y=d / 2 - 224, z=h + 60 + r * 120) for r in range(3) for c in range(6)]
    mat = s3d.at(s3d.box("bench_mat", 520, 360, 6), x=-120, y=-60, z=h)
    finish(mat, "leather", faded_fabric(base="#2f312e", dark="#121312", seed=66))
    # The lamp: a weighted foot, two jointed arms, a deep shade bent over the mat.
    foot = s3d.at(s3d.cylinder("lamp_foot", 150, 30), x=w / 2 - 200, y=60, z=h)
    arm1 = s3d.at(s3d.cylinder("lamp_arm", 18, 420), x=w / 2 - 200, y=60, z=h + 30, ry=-25)
    arm2 = s3d.at(s3d.cylinder("lamp_arm", 16, 380), x=w / 2 - 380, y=60, z=h + 410, ry=-110)
    shade = s3d.at(s3d.cone("lamp_shade", 190, 160, d2=60), x=w / 2 - 700, y=60, z=h + 300, ry=165)
    shade = s3d.shell(shade, 3, open="bottom")
    lamp = s3d.group("bench_lamp", foot, arm1, arm2, shade)
    finish(lamp, "painted_metal", worn_paint(base="#2b2c2a", under="#0d0d0c", tile=150, seed=67))
    works = [s3d.at(p, x=-180, y=-60, z=h + 6) for p in clock_movement()]
    loupe = s3d.at(s3d.cone("loupe", 40, 40, d2=26), x=60, y=-140, z=h + 6, rx=90)
    tweezers = [s3d.at(s3d.box("tweezer", 4, 120, 3), x=100 + i * 8, y=-30, z=h + 6, rz=8 - i * 4) for i in range(2)]
    brass = s3d.group("bench_works", *works, loupe, *tweezers, *pulls)
    finish(brass, "brass", tarnished_metal(seed=68))
    return s3d.group("watch_bench", wood, mat, lamp, brass)


def wall_clock_round():
    """A round wall clock: a deep turned case, a brass bezel. The face is laid on by the game."""
    case = s3d.at(s3d.revolve("clock_case", [(0, 0), (175, 0), (178, 20), (168, 60), (160, 75), (0, 75)]), rx=90)
    finish(case, "walnut", dark_walnut(seed=70, tile=200))
    bezel = s3d.at(s3d.torus("bezel", 320, 18), y=-76, rx=90)
    finish(bezel, "brass", tarnished_metal(seed=71))
    return s3d.group("wall_clock_round", case, bezel)


def regulator_clock():
    """A Vienna regulator: tall glazed case, crest and drop finial; the game swings the pendulum."""
    w, d, h = 400, 150, 980
    case = s3d.box("regulator_case", w, d, h)
    s3d.pocket(case, s3d.rect(250, 520, r=8), depth=110, on=case.face("-Y").move(y=330))
    s3d.pocket(case, s3d.circle(270), depth=20, on=case.face("-Y").move(y=790))
    crest = s3d.at(s3d.wedge("crest", w + 60, d + 30, 110, top=120), z=h)
    finial = s3d.at(s3d.revolve("finial", [(0, 0), (40, 0), (30, 40), (45, 80), (10, 140), (0, 150)]), z=-150)
    finial = s3d.at(finial, rx=180, z=0)
    corbels = [s3d.at(s3d.box("corbel", 40, d + 10, 60), x=sx * (w / 2 + 10), z=h - 60) for sx in (-1, 1)]
    wood = s3d.group("regulator_wood", case, crest, finial, *corbels)
    finish(wood, "walnut", dark_walnut(seed=72, tile=300))
    bob_back = s3d.at(s3d.box("case_back", w - 80, 10, h - 80), y=d / 2 - 30, z=40)
    finish(bob_back, "painted_metal", worn_paint(base="#4a463c", under="#1a1814", tile=200, seed=73))
    glass = s3d.at(s3d.box("door_glass", 260, 4, 530), y=-d / 2 - 2, z=70)
    s3d.material(glass, "glass")
    return s3d.group("regulator_clock", wood, bob_back, glass)


def mantel_clock():
    """An arched mantel clock on a stepped plinth: a 'Napoleon hat' case in dark wood."""
    pts = [(-210, 0), (210, 0), (210, 120)]
    for i in range(1, 20):
        t = i / 20
        x = 210 - 420 * t
        y = 120 + 110 * math.sin(math.pi * t) ** 0.8 + (40 if 0.35 < t < 0.65 else 0) * math.sin(math.pi * (t - 0.35) / 0.3)
        pts.append((x, y))
    pts.append((-210, 120))
    body = s3d.extrude("mantel_body", s3d.poly(pts), 130)
    body = s3d.at(body, rx=90, y=65)
    plinth = s3d.at(s3d.box("mantel_plinth", 460, 160, 30), z=-30)
    s3d.chamfer(plinth, 8)
    feet = [s3d.at(s3d.sphere("bun_foot", 30), x=sx * 200, y=sy * 55, z=-55) for sx in (-1, 1) for sy in (-1, 1)]
    wood = s3d.group("mantel_wood", body, plinth, *feet)
    finish(wood, "walnut", dark_walnut(seed=74, tile=200))
    bezel = s3d.at(s3d.torus("mantel_bezel", 170, 10), y=-68, z=150, rx=90)
    finish(bezel, "brass", tarnished_metal(seed=75))
    return s3d.group("mantel_clock", wood, bezel)


def carriage_clock():
    w, d, h = 110, 90, 140
    frame = [s3d.at(s3d.box("carriage_post", 12, 12, h), x=sx * w / 2, y=sy * d / 2) for sx in (-1, 1) for sy in (-1, 1)]
    top = s3d.at(s3d.box("carriage_top", w + 20, d + 20, 14), z=h)
    base = s3d.at(s3d.box("carriage_base", w + 24, d + 24, 14), z=-14)
    handle = s3d.at(s3d.torus("carriage_handle", 90, 8), z=h + 14, rx=90)
    s3d.scale(handle, (1.0, 1.0, 0.6))
    metal = s3d.group("carriage_brass", *frame, top, base, handle)
    finish(metal, "brass", tarnished_metal(seed=76))
    glass = s3d.box("carriage_glass", w - 4, d - 4, h)
    s3d.material(glass, "glass")
    dial = s3d.at(s3d.box("carriage_dial", 80, 4, 80), y=-d / 2 + 6, z=50)
    s3d.material(dial, "ceramic", color="#b9b3a0")
    return s3d.group("carriage_clock", metal, glass, dial)


def shop_shelves():
    """Tall open shelves of dark wood with a cornice, for clocks waiting to be mended."""
    w, d, h = 1400, 320, 2000
    sides = [s3d.at(s3d.box("side", 30, d, h), x=sx * (w / 2 - 15)) for sx in (-1, 1)]
    shelves = [s3d.at(s3d.box("shelf", w - 60, d - 10, 26), z=z) for z in (80, 520, 940, 1360, h - 26)]
    back = s3d.at(s3d.box("back", w, 12, h), y=d / 2 - 6)
    cornice = s3d.at(s3d.box("cornice", w + 60, d + 40, 70), z=h)
    s3d.chamfer(cornice, 20, edges="bottom")
    kick = s3d.at(s3d.box("kick", w - 60, 20, 80), y=-d / 2 + 20)
    case = s3d.group("shelves_wood", *sides, *shelves, back, cornice, kick)
    finish(case, "walnut", dark_walnut(seed=77, tile=500))
    # Things on the shelves: boxes of parts, a stack of ledgers, tins.
    things = []
    for i, (x, z, bw, bh) in enumerate([(-450, 106, 260, 140), (380, 106, 200, 90), (-80, 546, 180, 120), (420, 966, 240, 80), (-430, 1386, 220, 160)]):
        b = s3d.at(s3d.box("parts_box", bw, 220, bh), x=x, y=-10, z=z, rz=(i % 3 - 1) * 6)
        s3d.soften(b, 4)
        things.append(b)
    boxes = s3d.group("shelf_boxes", *things)
    finish(boxes, "fabric", faded_fabric(base="#4e4a42", dark="#1b1915", seed=78))
    tins = [s3d.at(s3d.cylinder("tin", 90, 110), x=150 + i * 100, y=0, z=546) for i in range(3)]
    tg = s3d.group("shelf_tins", *tins)
    finish(tg, "painted_metal", worn_paint(base="#3d3e3a", under="#151514", tile=100, seed=79))
    return s3d.group("shop_shelves", case, boxes, tg)


def trapdoor():
    """The cellar trapdoor: planks in a frame, strap hinges, an iron ring to lift it."""
    w = 900
    frame = [s3d.at(s3d.box("trap_frame", w + 80, 40, 30), y=sy * (w / 2 + 20)) for sy in (-1, 1)]
    frame += [s3d.at(s3d.box("trap_frame", 40, w + 80, 30), x=sx * (w / 2 + 20)) for sx in (-1, 1)]
    planks = [s3d.at(s3d.box("plank", w / 6 - 6, w, 28), x=-w / 2 + w / 12 + i * w / 6) for i in range(6)]
    for p in planks:
        s3d.soften(p, 3)
    battens = [s3d.at(s3d.box("batten", w - 60, 90, 20), y=sy * 280, z=28) for sy in (-1, 1)]
    wood = s3d.group("trap_wood", *frame, *planks, *battens)
    finish(wood, "pine", old_wood(dark="#120c08", mid="#2e2219", light="#4a3828", seed=80, tile=500))
    hinges = [s3d.at(s3d.box("strap_hinge", 50, 380, 6), x=sx * 300, y=w / 2 - 190, z=28) for sx in (-1, 1)]
    ring = s3d.at(s3d.torus("lift_ring", 110, 14), y=-w / 2 + 120, z=30)
    staple = s3d.at(s3d.box("ring_staple", 40, 30, 10), y=-w / 2 + 70, z=28)
    iron = s3d.group("trap_iron", *hinges, ring, staple)
    finish(iron, "painted_metal", tarnished_metal(seed=81))
    return s3d.group("trapdoor", wood, iron)


def stool():
    seat = s3d.at(s3d.cylinder("stool_seat", 360, 40), z=620)
    s3d.soften(seat, 10)
    legs = [s3d.at(s3d.cylinder("stool_leg", 34, 640), x=140 * math.cos(a), y=140 * math.sin(a), rx=8 * math.sin(a), ry=-8 * math.cos(a))
            for a in (0, 2.094, 4.189)]
    ring = s3d.at(s3d.torus("stool_ring", 300, 16), z=240)
    g = s3d.group("stool", seat, *legs, ring)
    return finish(g, "walnut", dark_walnut(seed=82, tile=200))


PIECES = {
    "shop_counter": shop_counter,
    "watch_bench": watch_bench,
    "wall_clock_round": wall_clock_round,
    "regulator_clock": regulator_clock,
    "mantel_clock": mantel_clock,
    "carriage_clock": carriage_clock,
    "shop_shelves": shop_shelves,
    "trapdoor": trapdoor,
    "stool": stool,
}


def build(pieces):
    out_dir = sys.argv[1]
    wanted = sys.argv[2:] or list(pieces)
    failed = []
    for name in wanted:
        s3d.empty_scene()
        # Sixteen segments a turn: round enough in torchlight, small enough to ship forty pieces.
        s3d.facets(16)
        try:
            s3d.export(pieces[name](), os.path.join(out_dir, f"{name}.glb"))
            print(f"wrote {name}")
        except Exception:  # report every piece that fails, keep building the rest
            import traceback
            traceback.print_exc()
            failed.append(name)
    print("failed:", failed)


if __name__ == "__main__":
    build(PIECES)
