"""The nursery's furniture and toys, modelled with sand3d (Apache-2.0), one GLB per piece.

blender -b --factory-startup -P art/run_sand3d.py -- art/nursery.py <absolute out dir> [piece ...]

Matched to the art direction's style key: a painted cot with an arched headboard and a star,
a rocking horse tipped on its side, an open bookshelf with books and a star box, a carousel
music box, letter blocks, a star ball, a braided rug, a teddy bear and the panelled door.
Paint is chalky and chipped, wood shows through, fabric is faded. Millimetres throughout.
"""
import math
import os
import sys

import sand3d as s3d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furniture import faded_fabric, finish, old_wood, tarnished_metal, worn_paint  # noqa: E402


def chalk_white(seed=21):
    return worn_paint(base="#a9a79d", under="#3b342b", tile=260, seed=seed)


def star_outline(r, inner=0.45, turn=90):
    pts = []
    for k in range(10):
        a = math.radians(turn + k * 36)
        rr = r if k % 2 == 0 else r * inner
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    return s3d.poly(pts)


def arched_panel(name, w, h, rise, t):
    """A flat board w wide, h tall at its sides, its top an arc rising `rise` in the middle."""
    pts = [(-w / 2, 0), (w / 2, 0), (w / 2, h)]
    for i in range(1, 16):
        x = w / 2 - w * i / 16
        y = h + rise * math.sin(math.pi * i / 16)
        pts.append((x, y))
    pts.append((-w / 2, h))
    board = s3d.extrude(name, s3d.poly(pts), t)
    return board


def cot():
    w, d = 1250, 700
    rail_h = 880
    parts = []
    for sx in (-1, 1):
        head = arched_panel("headboard" if sx < 0 else "footboard", d - 40, 760 if sx < 0 else 700, 200 if sx < 0 else 110, 28)
        head = s3d.at(head, x=sx * (w / 2), rx=90, rz=90, z=60)
        if sx < 0:
            s3d.pocket(head, star_outline(70), depth=8, on=head.face("bottom").move(x=0, y=600))
        parts.append(head)
        for sy in (-1, 1):
            post = s3d.revolve("post", [(0, 0), (24, 0), (24, 60), (20, 80), (22, 860), (18, 900), (0, 900)])
            parts.append(s3d.at(post, x=sx * (w / 2), y=sy * (d / 2 - 12)))
            parts.append(s3d.at(s3d.sphere("finial", 58), x=sx * (w / 2), y=sy * (d / 2 - 12), z=905))
    for sy in (-1, 1):
        parts.append(s3d.at(s3d.box("top_rail", w - 40, 34, 36), y=sy * (d / 2 - 12), z=rail_h - 40))
        parts.append(s3d.at(s3d.box("low_rail", w - 40, 34, 34), y=sy * (d / 2 - 12), z=300))
        for i in range(12):
            x = -w / 2 + 90 + i * (w - 180) / 11
            parts.append(s3d.at(s3d.cylinder("spindle", 18, rail_h - 370), x=x, y=sy * (d / 2 - 12), z=330))
    frame = s3d.group("cot_frame", *parts)
    finish(frame, "pine", chalk_white())
    mattress = s3d.at(s3d.box("mattress", w - 70, d - 60, 120), z=320)
    s3d.soften(mattress, 30)
    spots = s3d.pattern("cells", 40, seed=5).levels(0.75, 0.9)
    stain = s3d.pattern("perlin", 120, octaves=3, seed=6)
    ticking = s3d.texture(220, px=512, height=0.1 * spots,
                          color=(0.35 + 0.35 * stain + 0.4 * spots, "#26272a", "#6b6d70", "#a7a8a4"),
                          roughness=(stain, 0.85, 1.0))
    finish(mattress, "fabric", ticking)
    blanket = s3d.at(s3d.box("blanket", 420, 40, 520), x=180, y=-d / 2 - 6, z=400)
    s3d.displace(blanket, 18, 80, seed=9)
    s3d.soften(blanket, 12)
    lace = s3d.pattern("bubbles", 14, seed=3).levels(0.4, 0.6)
    finish(blanket, "fabric", s3d.texture(120, px=256, height=0.4 * lace, color=(lace, "#4a4a46", "#b9b6ab"), roughness=(lace, 0.8, 1.0)))
    return s3d.group("cot", frame, mattress, blanket)


def rocking_horse():
    """A rocking horse built upright on its rockers; the game lays it on its side."""
    rocker_pts = []
    r = 1400
    for i in range(0, 21):
        a = math.radians(-24 + 48 * i / 20)
        rocker_pts.append((r * math.sin(a), r - r * math.cos(a)))
    path_rocker = s3d.spline([(x, y + 0.0) for x, y in rocker_pts])
    band = s3d.stroke(path_rocker, 60)
    rockers = []
    for sy in (-1, 1):
        rk = s3d.extrude("rocker", band, 30)
        rockers.append(s3d.at(rk, y=sy * 170 - 15, rx=90))
    stretchers = [s3d.at(s3d.cylinder("stretcher", 30, 340), x=x, y=-170, z=70, rx=-90) for x in (-380, 380)]
    # The horse: a barrel body lofted rump to chest, an arched neck, a long tapering head.
    body = s3d.loft("body", s3d.station(0, 150, 170), s3d.station(180, 205, 230), s3d.station(430, 215, 225), s3d.station(600, 150, 175))
    body = s3d.at(body, x=-300, z=500, ry=90)
    neck = s3d.loft("neck", s3d.station(0, 120, 150), s3d.station(160, 95, 125), s3d.station(320, 80, 105))
    neck = s3d.at(neck, x=230, z=560, ry=32)
    head = s3d.loft("head", s3d.station(0, 90, 115), s3d.station(110, 92, 120), s3d.station(250, 66, 78), s3d.station(300, 52, 60), tip=("flat", "round"))
    head = s3d.at(head, x=390, z=840, ry=118)
    ears = [s3d.at(s3d.cone("ear", 44, 90), x=375, y=sy * 32, z=905, ry=-15) for sy in (-1, 1)]
    mane = [s3d.at(s3d.box("mane", 34, 26, 60), x=230 + i * 26, z=640 + i * 44, ry=32) for i in range(6)]
    for m in mane:
        s3d.soften(m, 8)
    eyes = [s3d.at(s3d.sphere("eye", 22), x=430, y=sy * 50, z=830) for sy in (-1, 1)]
    s3d.material(s3d.group("eyes", *eyes), "glossy_plastic", color="#0a0a0a")
    tail = s3d.at(s3d.loft("tail", s3d.station(0, 50, 40), s3d.station(260, 24, 20), tip=("flat", "round")), x=-330, z=520, ry=-150)
    saddle = s3d.at(s3d.box("saddle", 220, 240, 40), x=-30, z=700)
    s3d.soften(saddle, 15)
    legs = [s3d.at(s3d.box("leg", 50, 40, 420), x=sx * 220, y=sy * 80, z=90, ry=-sx * 12) for sx in (-1, 1) for sy in (-1, 1)]
    for leg in legs:
        s3d.soften(leg, 10)
    painted = s3d.group("horse_painted", body, neck, head, *ears, *legs)
    dapple = s3d.pattern("cells", 45, seed=8).levels(0.55, 0.85)
    chips = s3d.pattern("creases", 30, seed=9).levels(0.75, 0.95)
    coat = s3d.texture(300, px=512, height=-0.3 * chips,
                       color=(0.75 - 0.45 * dapple - 0.9 * chips, "#2b241c", "#77756c", "#b4b1a6"),
                       roughness=(dapple, 0.6, 0.9))
    finish(painted, "pine", coat)
    wood = s3d.group("horse_wood", *rockers, *stretchers, tail, saddle, *mane)
    finish(wood, "walnut", old_wood(seed=31))
    return s3d.group("rocking_horse", painted, wood, s3d.group("horse_eyes", *eyes))


def bookshelf():
    w, d, h = 900, 320, 1250
    sides = [s3d.at(s3d.box("side", 24, d, h), x=sx * (w / 2 - 12)) for sx in (-1, 1)]
    shelves = [s3d.at(s3d.box("shelf", w - 48, d - 10, 22), z=z) for z in (40, 420, 820, h - 22)]
    back = s3d.at(s3d.box("back", w, 10, h), y=d / 2 - 5)
    case = s3d.group("shelf_case", *sides, *shelves, back)
    finish(case, "pine", worn_paint(base="#77756b", under="#2c2720", tile=280, seed=33))
    books = []
    x = -w / 2 + 40
    heights = [230, 260, 210, 250, 270, 190, 240]
    for i, hb in enumerate(heights):
        bw = 30 + (i * 7) % 18
        lean = 9 if i == len(heights) - 1 else 0
        books.append(s3d.at(s3d.box("book", bw, 200, hb), x=x + bw / 2, y=10, z=842, ry=lean))
        x += bw + 2
    for i in range(4):
        books.append(s3d.at(s3d.box("book", 210, 160, 34), x=w / 2 - 160, y=10, z=442 + i * 36, rz=(i % 2) * 6))
    cloth = s3d.texture(150, px=256, height=0.1 * s3d.pattern("perlin", 20),
                        color=(s3d.pattern("perlin", 60, octaves=2, seed=4), "#1d1c1a", "#3e3a33", "#585248"),
                        roughness=(s3d.pattern("perlin", 30), 0.7, 0.95))
    bg = s3d.group("books", *books)
    finish(bg, "fabric", cloth)
    box = s3d.at(s3d.box("star_box", 300, 220, 200), x=-w / 2 + 200, y=0, z=62)
    s3d.soften(box, 6)
    s3d.pocket(box, star_outline(55), depth=4, on=box.face("-Y").move(x=-w / 2 + 200, y=100))
    finish(box, "fabric", chalk_white(seed=35))
    return s3d.group("bookshelf", case, bg, box)


def music_box():
    """A carousel music box: stepped base, brass poles, little horses, a scalloped canopy."""
    base = s3d.revolve("base", [(0, 0), (120, 0), (120, 40), (110, 50), (110, 70), (0, 70)])
    floor = s3d.at(s3d.cylinder("deck", 200, 10), z=70)
    poles = s3d.at(s3d.cylinder("pole", 6, 170), on=s3d.ring(6, 75), z=80)
    centre = s3d.at(s3d.cylinder("centre", 30, 190), z=80)
    canopy = s3d.at(s3d.revolve("canopy", [(0, 0), (125, 0), (122, -14), (110, 8), (40, 80), (10, 95), (0, 95)]), z=255)
    finial = s3d.at(s3d.sphere("top", 18), z=350)
    horses = []
    for i, f in enumerate(s3d.ring(6, 75)):
        hb = s3d.box("pony", 46, 14, 26)
        s3d.soften(hb, 6)
        horses.append(s3d.at(hb, on=f, z=150 + (i % 2) * 25, rz=90))
    metal = s3d.group("carousel_metal", poles, centre, finial)
    finish(metal, "brass", tarnished_metal())
    painted = s3d.group("carousel_paint", base, floor, canopy, *horses)
    finish(painted, "pine", worn_paint(base="#9c998f", under="#3a2f26", tile=120, seed=41))
    return s3d.group("music_box", metal, painted)


def letter_blocks():
    blocks = []
    spots = [(0, 0, 0, 0), (75, 10, 0, 20), (35, -60, 0, -15), (40, 0, 62, 8)]
    for i, (x, y, z, rz) in enumerate(spots):
        b = s3d.box("block", 60, 60, 60)
        s3d.soften(b, 5)
        s3d.pocket(b, s3d.text("ABCD"[i], 38), depth=3, on=b.face("-Y").move(y=30))
        blocks.append(s3d.at(b, x=x, y=y, z=z, rz=rz))
    g = s3d.group("letter_blocks", *blocks)
    return finish(g, "pine", worn_paint(base="#9a978c", under="#4a3e30", tile=80, seed=43))


def star_ball():
    ball = s3d.sphere("ball", 190)
    spots = s3d.pattern("cells", 30, seed=12).levels(0.7, 0.85)
    skin = s3d.texture(200, px=256, height=0.05 * spots,
                       color=(0.6 - 0.5 * spots + 0.2 * s3d.pattern("perlin", 60, seed=2), "#2c2d30", "#6f7175", "#9fa1a2"),
                       roughness=(spots, 0.5, 0.8))
    return finish(ball, "rubber", skin)


def braided_rug():
    """An oval rug of braided rings, each ring a soft coil of slightly different shade."""
    rings = []
    for i in range(7):
        d = 260 + i * 190
        ring = s3d.torus("ring", d, 70)
        s3d.scale(ring, (1.0, 0.72, 0.22))
        rings.append(ring)
    centre = s3d.cylinder("centre", 260, 14)
    s3d.scale(centre, (1.0, 0.72, 1.0))
    rug = s3d.group("braided_rug", centre, *rings)
    braid = s3d.pattern("stripes", (9, 1e6)).warp(s3d.pattern("perlin", 20), 3)
    fibre = s3d.pattern("strands", (6, 0.8), seed=5)
    tone = s3d.pattern("perlin", 200, octaves=2, seed=4)
    skin = s3d.texture(120, px=256, height=0.25 * braid + 0.15 * fibre,
                       color=(0.45 + 0.35 * tone + 0.12 * braid + 0.15 * fibre, "#2b2a27", "#3d3b37", "#55524c"),
                       roughness=(braid, 0.9, 1.0))
    return finish(rug, "fabric", skin)


def teddy_bear():
    body = s3d.at(s3d.sphere("body", 160), z=60)
    s3d.scale(body, (1.0, 0.85, 1.2))
    head = s3d.at(s3d.sphere("head", 120), z=230)
    snout = s3d.at(s3d.sphere("snout", 50), y=-50, z=255)
    ears = [s3d.at(s3d.sphere("ear", 46), x=sx * 45, z=300) for sx in (-1, 1)]
    arms = [s3d.at(s3d.sphere("arm", 60), x=sx * 85, y=-20, z=130) for sx in (-1, 1)]
    for a in arms:
        s3d.scale(a, (0.8, 0.8, 1.5))
    legs = [s3d.at(s3d.sphere("leg", 70), x=sx * 50, y=-60, z=20) for sx in (-1, 1)]
    for leg in legs:
        s3d.scale(leg, (0.9, 1.4, 0.8))
    bear = s3d.group("teddy", body, head, snout, *ears, *arms, *legs)
    fur = s3d.pattern("strands", (6, 1.2), seed=7).warp(s3d.pattern("perlin", 10), 2)
    skin = s3d.texture(80, px=256, height=0.2 * fur,
                       color=(0.4 + 0.3 * fur + 0.3 * s3d.pattern("perlin", 40, seed=8), "#1c1712", "#4a4036", "#6d6152"),
                       roughness=(fur, 0.85, 1.0))
    return finish(bear, "fabric", skin)


def panelled_door():
    w, h, t = 860, 2040, 42
    leaf = s3d.box("door_leaf", w, t, h)
    for face in ("-Y", "+Y"):
        for xc in (-w / 4 + 10, w / 4 - 10):
            for zc, ph in ((h * 0.27, h * 0.36), (h * 0.73, h * 0.36)):
                s3d.pocket(leaf, s3d.rect(w / 2 - 130, ph, r=6), depth=7, on=leaf.face(face).move(x=xc if face == "-Y" else -xc, y=zc))
    finish(leaf, "pine", chalk_white(seed=51))
    knobs = []
    for sy in (-1, 1):
        knobs.append(s3d.at(s3d.sphere("knob", 52), x=w / 2 - 70, y=sy * (t / 2 + 30), z=980))
        knobs.append(s3d.at(s3d.cylinder("rose", 60, 10), x=w / 2 - 70, y=sy * (t / 2 + 4), z=980, rx=90))
    kg = s3d.group("door_knobs", *knobs)
    finish(kg, "brass", tarnished_metal(seed=9))
    return s3d.group("panelled_door", leaf, kg)


PIECES = {
    "cot": cot,
    "rocking_horse": rocking_horse,
    "bookshelf": bookshelf,
    "music_box": music_box,
    "letter_blocks": letter_blocks,
    "star_ball": star_ball,
    "braided_rug": braided_rug,
    "teddy_bear": teddy_bear,
    "panelled_door": panelled_door,
}


if __name__ == "__main__":
    out_dir = sys.argv[1]
    wanted = sys.argv[2:] or list(PIECES)
    failed = []
    for name in wanted:
        s3d.empty_scene()
        try:
            piece = PIECES[name]()
            path = os.path.join(out_dir, f"{name}.glb")
            s3d.export(piece, path)
            print(f"wrote {path}")
        except Exception as exc:  # report every piece that fails, keep building the rest
            import traceback
            traceback.print_exc()
            failed.append(name)
    print("failed:", failed)
