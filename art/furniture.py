"""The house's furniture, modelled with sand3d (Apache-2.0) and exported as one GLB per piece.

Run headless with Blender (5.x), sand3d's src on the path:
  blender -b --factory-startup -P art/run_sand3d.py -- art/furniture.py <absolute out dir> [piece ...]

Every piece is built at real size in millimetres, wood and paint carry baked tiling textures
(grain, rings, worn paint, grime), and nothing is a plain block: legs are turned, doors are
panelled, edges are softened. The game reads the GLBs with game/src/assets/read-glb.js.
"""
import os
import sys

import sand3d as s3d


# ---- surfaces ---------------------------------------------------------------------------------

def old_wood(dark="#140c07", mid="#3a281a", light="#5e4630", tile=260, seed=0):
    """Hardwood with long grain, warped rings and a grimy, uneven finish."""
    grain = s3d.pattern("strands", (110, 1.8), seed=seed).warp(s3d.pattern("perlin", 70, seed=seed), 5)
    rings = s3d.pattern("stripes", (1e6, 11)).warp(s3d.pattern("perlin", 50, octaves=2, seed=seed + 1), 6)
    grime = s3d.pattern("perlin", 140, octaves=3, seed=seed + 2)
    return s3d.texture(tile, px=512,
                       height=0.22 * grain + 0.08 * rings,
                       color=(0.4 + 0.3 * rings + 0.3 * grain + 0.3 * grime, dark, mid, light),
                       roughness=(grime, 0.55, 0.85))


def worn_paint(base="#6b6a60", under="#2a2621", tile=300, seed=3):
    """Paint gone chalky and cracked, the dark undercoat showing in the cracks."""
    paint = s3d.pattern("perlin", 70, octaves=3, seed=seed)
    cracks = s3d.pattern("creases", 40, seed=seed + 1).levels(0.72, 0.95)
    return s3d.texture(tile, px=512,
                       height=-0.4 * cracks + 0.1 * paint,
                       color=(0.55 + 0.45 * paint - 1.2 * cracks, under, base),
                       roughness=(paint, 0.65, 0.95))


def tarnished_metal(tile=120, seed=5):
    rust = s3d.pattern("turbulence", 25, octaves=3, seed=seed)
    return s3d.texture(tile, px=256, height=0.2 * rust,
                       color=(0.5 + 0.5 * rust, "#151515", "#3b3a36", "#5c5a52"),
                       roughness=(rust, 0.35, 0.8))


def faded_fabric(base="#4b4944", dark="#1f1d1b", tile=160, seed=7):
    weave = s3d.pattern("stripes", (3, 1e6)) * s3d.pattern("stripes", (1e6, 3))
    stain = s3d.pattern("perlin", 90, octaves=3, seed=seed)
    return s3d.texture(tile, px=512, height=0.15 * weave,
                       color=(0.45 + 0.5 * stain + 0.1 * weave, dark, base),
                       roughness=(stain, 0.85, 1.0))


def finish(ob, kind, tex):
    s3d.material(ob, kind, texture=tex)
    s3d.unwrap(ob)
    return ob


# ---- turned parts -----------------------------------------------------------------------------

def turned_leg(name, h, d=44):
    """A lathe-turned leg: foot, bulb, neck, square-ish shoulder."""
    r = d / 2
    profile = [(0, 0), (r * 0.7, 0), (r * 0.8, h * 0.04), (r * 0.55, h * 0.12), (r * 0.95, h * 0.3),
               (r * 0.6, h * 0.45), (r * 0.7, h * 0.62), (r * 0.5, h * 0.75), (r * 1.0, h * 0.8),
               (r * 1.0, h), (0, h)]
    return s3d.revolve(name, profile)


# ---- pieces -----------------------------------------------------------------------------------

def dining_chair():
    seat_h, w, d = 460, 440, 420
    seat = s3d.at(s3d.box("seat", w, d, 32), z=seat_h - 32)
    s3d.soften(seat, 6)
    legs = [s3d.at(turned_leg("leg", seat_h - 32), x=sx * (w / 2 - 30), y=sy * (d / 2 - 30))
            for sx in (-1, 1) for sy in (-1, 1)]
    stiles = [s3d.at(s3d.box("stile", 34, 30, 520), x=sx * (w / 2 - 24), y=d / 2 - 22, z=seat_h - 10, rx=-6)
              for sx in (-1, 1)]
    top = s3d.at(s3d.box("top_rail", w - 20, 34, 70), y=d / 2 - 8, z=seat_h + 440, rx=-6)
    s3d.soften(top, 10)
    slats = [s3d.at(s3d.box("slat", 26, 14, 330), x=i * 70, y=d / 2 - 14, z=seat_h + 90, rx=-6) for i in (-1, 0, 1)]
    rails = [s3d.at(s3d.box("rail", w - 70, 18, 22), y=sy * (d / 2 - 30), z=150) for sy in (-1, 1)]
    for p in stiles + slats + rails:
        s3d.soften(p, 4)
    chair = s3d.group("dining_chair", seat, *legs, *stiles, top, *slats, *rails)
    return finish(chair, "walnut", old_wood(seed=1))


def dining_table(length=2200, width=950):
    h = 760
    top = s3d.at(s3d.box("table_top", length, width, 40), z=h - 40)
    s3d.chamfer(top, 6)
    apron = s3d.at(s3d.shell(s3d.box("apron", length - 160, width - 160, 110), 22, open="top bottom"), z=h - 150)
    legs = [s3d.at(turned_leg("leg", h - 40, 80), x=sx * (length / 2 - 110), y=sy * (width / 2 - 110))
            for sx in (-1, 1) for sy in (-1, 1)]
    table = s3d.group("dining_table", top, apron, *legs)
    return finish(table, "walnut", old_wood(seed=2, tile=420))


def wardrobe():
    w, d, h = 1150, 560, 1950
    carcass = s3d.box("carcass", w, d, h)
    for x0 in (-w / 4, w / 4):
        for zc, ph in ((h * 0.3, h * 0.36), (h * 0.73, h * 0.36)):
            s3d.pocket(carcass, s3d.rect(w / 2 - 150, ph, r=18), depth=10, on=carcass.face("-Y").move(x=x0, y=zc))
    cornice = s3d.at(s3d.box("cornice", w + 60, d + 40, 70), z=h)
    s3d.chamfer(cornice, 18, edges="bottom")
    plinth = s3d.at(s3d.box("plinth", w + 20, d + 10, 90), z=0)
    knobs = [s3d.at(s3d.sphere("knob", 32), x=sx * 40, y=-d / 2 - 14, z=h * 0.52) for sx in (-1, 1)]
    s3d.material(s3d.group("knobs", *knobs), "brass", texture=tarnished_metal())
    body = s3d.group("wardrobe_wood", carcass, cornice, plinth)
    finish(body, "walnut", old_wood(seed=4, tile=500))
    s3d.unwrap(s3d.group("knob_set", *knobs))
    return s3d.group("wardrobe", body, *knobs)


def longcase_clock():
    base = s3d.box("clock_base", 520, 300, 520)
    trunk = s3d.at(s3d.box("trunk", 420, 250, 980), z=520)
    s3d.pocket(trunk, s3d.rect(240, 700, r=60), depth=8, on=trunk.face("-Y").move(y=470))
    hood = s3d.at(s3d.box("hood", 520, 300, 560), z=1500)
    crest = s3d.at(s3d.wedge("crest", 560, 320, 120, top=200), z=2060)
    s3d.pocket(hood, s3d.circle(340), depth=12, on=hood.face("-Y").move(y=280))
    case = s3d.group("clock_case", base, trunk, hood, crest)
    finish(case, "walnut", old_wood(seed=6, tile=420))
    dial = s3d.at(s3d.cylinder("dial", 320, 4), y=-150 + 10, z=1780, rx=90)
    finish(dial, "ceramic", worn_paint(base="#bdb8a6", under="#5a564c", tile=200, seed=9))
    hands = [s3d.at(s3d.box("hand", 12, 4, l), y=-150, z=1780 + l / 2, ry=a) for l, a in ((110, 20), (150, -130))]
    s3d.material(s3d.group("hands", *hands), "painted_metal", color="#101010")
    return s3d.group("longcase_clock", case, dial, *hands)


def cot():
    """A child's cot: two panelled ends, rails of turned bars, a thin mattress."""
    w, d, h = 1250, 680, 900
    ends = []
    for sx in (-1, 1):
        panel = s3d.at(s3d.box("end_panel", 36, d, h), x=sx * (w / 2))
        s3d.pocket(panel, s3d.rect(d - 140, h - 360, r=30), depth=6, on=panel.face("+X" if sx > 0 else "-X").move(y=h * 0.55))
        s3d.soften(panel, 8)
        ends.append(panel)
    rails = []
    for sy in (-1, 1):
        rails.append(s3d.at(s3d.box("top_rail", w, 36, 40), y=sy * (d / 2 - 18), z=h - 60))
        rails.append(s3d.at(s3d.box("low_rail", w, 36, 36), y=sy * (d / 2 - 18), z=300))
        for i in range(13):
            x = -w / 2 + 70 + i * (w - 140) / 12
            rails.append(s3d.at(s3d.cylinder("bar", 20, h - 380), x=x, y=sy * (d / 2 - 18), z=330))
    frame = s3d.group("cot_frame", *ends, *rails)
    finish(frame, "pine", worn_paint(base="#8c8a80", under="#3a352d", seed=11))
    mattress = s3d.at(s3d.box("mattress", w - 60, d - 50, 110), z=310)
    s3d.soften(mattress, 30)
    finish(mattress, "fabric", faded_fabric(seed=12))
    return s3d.group("cot", frame, mattress)


def armchair():
    """A wingback armchair: deep seat cushion, high back, flared wings, scrolled arms."""
    w, d = 860, 820
    seat = s3d.at(s3d.box("seat_base", w, d, 260), z=140)
    s3d.soften(seat, 30)
    cushion = s3d.at(s3d.box("cushion", w - 220, d - 160, 120), y=-40, z=400)
    s3d.soften(cushion, 45)
    back = s3d.loft("back", s3d.station(0, w - 120, 220), s3d.station(500, w - 80, 200), s3d.station(780, w - 180, 160), s3d.station(840, w - 320, 120), tip=("flat", "round"))
    back = s3d.at(back, y=d / 2 - 120, z=400)
    wings = [s3d.at(s3d.box("wing", 120, 420, 620), x=sx * (w / 2 - 70), y=d / 2 - 300, z=520, rz=sx * 8) for sx in (-1, 1)]
    arms = [s3d.at(s3d.box("arm", 140, d - 120, 260), x=sx * (w / 2 - 70), y=0, z=340) for sx in (-1, 1)]
    for p in wings + arms:
        s3d.soften(p, 40)
    upholstery = s3d.group("upholstery", seat, cushion, back, *wings, *arms)
    finish(upholstery, "velvet", faded_fabric(base="#55524b", dark="#1a1917", seed=13))
    feet = [s3d.at(turned_leg("foot", 140, 50), x=sx * (w / 2 - 60), y=sy * (d / 2 - 60)) for sx in (-1, 1) for sy in (-1, 1)]
    feet_g = s3d.group("feet", *feet)
    finish(feet_g, "walnut", old_wood(seed=14))
    return s3d.group("armchair", upholstery, feet_g)


def sideboard():
    w, d, h = 1600, 480, 900
    body = s3d.at(s3d.box("body", w, d, h - 120), z=120)
    for i in range(3):
        x = -w / 3 + i * w / 3
        s3d.pocket(body, s3d.rect(w / 3 - 90, h - 360, r=12), depth=8, on=body.face("-Y").move(x=x, y=(h - 120) * 0.45))
    top = s3d.at(s3d.box("top", w + 40, d + 30, 36), z=h)
    s3d.chamfer(top, 8)
    legs = [s3d.at(turned_leg("leg", 120, 60), x=sx * (w / 2 - 50), y=sy * (d / 2 - 50)) for sx in (-1, 1) for sy in (-1, 1)]
    wood = s3d.group("sideboard_wood", body, top, *legs)
    finish(wood, "walnut", old_wood(seed=15, tile=400))
    pulls = [s3d.at(s3d.torus("pull", 40, 8), x=-w / 3 + i * w / 3, y=-d / 2 - 8, z=h * 0.62, rx=90) for i in range(3)]
    pg = s3d.group("pulls", *pulls)
    finish(pg, "brass", tarnished_metal())
    return s3d.group("sideboard", wood, pg)


def iron_bed():
    """A double bed with an iron frame of bars and finials, sheets thrown back."""
    w, l = 1450, 2050
    posts = [s3d.at(s3d.cylinder("post", 40, ph), x=sx * w / 2, y=sy * l / 2) for sx in (-1, 1) for sy, ph in ((-1, 1300), (1, 950))]
    finials = [s3d.at(s3d.sphere("finial", 70), x=sx * w / 2, y=sy * l / 2, z=ph - 10) for sx in (-1, 1) for sy, ph in ((-1, 1300), (1, 950))]
    bars = []
    for sy, top in ((-1, 1240), (1, 900)):
        bars.append(s3d.at(s3d.cylinder("rail", 30, w), y=sy * l / 2, z=top, ry=90))
        bars.append(s3d.at(s3d.cylinder("rail", 30, w), y=sy * l / 2, z=420, ry=90))
        for i in range(9):
            x = -w / 2 + (i + 1) * w / 10
            bars.append(s3d.at(s3d.cylinder("bar", 16, top - 420), x=x, y=sy * l / 2, z=420))
    frame = s3d.group("bed_frame", *posts, *finials, *bars)
    finish(frame, "painted_metal", worn_paint(base="#3e3d39", under="#141311", tile=200, seed=17))
    mattress = s3d.at(s3d.box("mattress", w - 60, l - 80, 220), z=420)
    s3d.soften(mattress, 50)
    sheet = s3d.at(s3d.box("sheet", w - 20, l * 0.45, 60), y=l * 0.12, z=630)
    s3d.displace(sheet, 35, 160, seed=4)
    s3d.soften(sheet, 25)
    pillow = s3d.at(s3d.box("pillow", w * 0.7, 380, 120), y=-l / 2 + 300, z=640)
    s3d.soften(pillow, 55)
    linen = s3d.group("linen", mattress, sheet, pillow)
    finish(linen, "fabric", faded_fabric(base="#8a877d", dark="#2d2b27", seed=18))
    return s3d.group("iron_bed", frame, linen)


PIECES = {
    "dining_chair": dining_chair,
    "dining_table": dining_table,
    "wardrobe": wardrobe,
    "longcase_clock": longcase_clock,
    "cot": cot,
    "armchair": armchair,
    "sideboard": sideboard,
    "iron_bed": iron_bed,
}


if __name__ == "__main__":
    out_dir = sys.argv[1]
    wanted = sys.argv[2:] or list(PIECES)
    for name in wanted:
        s3d.empty_scene()
        piece = PIECES[name]()
        path = os.path.join(out_dir, f"{name}.glb")
        s3d.export(piece, path)
        print(f"wrote {path}")
