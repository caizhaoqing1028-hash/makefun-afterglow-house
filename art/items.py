"""The things you pick up, modelled with sand3d (Apache-2.0), one GLB each.

blender -b --factory-startup -P art/run_sand3d.py -- art/items.py <absolute out dir> [item ...]

Father's notebook (cloth cover, page block, elastic band), a dry-cell battery, a film canister,
the front-door key on its ring, and a cartridge fuse. Millimetres throughout.
"""
import os
import sys

import sand3d as s3d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furniture import faded_fabric, finish, tarnished_metal, worn_paint  # noqa: E402


def notebook():
    cover = s3d.box("cover", 150, 210, 18)
    s3d.soften(cover, 3)
    finish(cover, "fabric", faded_fabric(base="#3d4440", dark="#121513", tile=80, seed=61))
    pages = s3d.at(s3d.box("pages", 144, 200, 14), x=3, z=2)
    lines = s3d.pattern("stripes", (1e6, 2.5))
    finish(pages, "fabric", s3d.texture(40, px=128, height=0.1 * lines, color=(lines, "#8f8b7d", "#c9c3b0"), roughness=(lines, 0.9, 1.0)))
    band = s3d.at(s3d.box("band", 10, 214, 20), x=55, z=-1)
    s3d.material(band, "rubber", color="#141414")
    return s3d.group("notebook", cover, pages, band)


def battery():
    body = s3d.cylinder("cell", 33, 58)
    label = s3d.pattern("stripes", (1e6, 12)) * 0.3 + s3d.pattern("perlin", 30, seed=4) * 0.7
    finish(body, "painted_metal", s3d.texture(60, px=128, height=0.05 * label, color=(label, "#1d1f1e", "#4a4f4c", "#8e958f"), roughness=(label, 0.4, 0.8)))
    cap = s3d.at(s3d.cylinder("cap", 10, 4), z=58)
    base = s3d.at(s3d.cylinder("base", 30, 1.5), z=-1)
    caps = s3d.group("caps", cap, base)
    finish(caps, "brushed_steel", tarnished_metal(tile=40, seed=62))
    return s3d.group("battery", body, caps)


def film_canister():
    can = s3d.cylinder("canister", 32, 52)
    lid = s3d.at(s3d.cylinder("lid", 35, 8), z=52)
    tin = s3d.group("tin", can, lid)
    finish(tin, "aluminium", tarnished_metal(tile=50, seed=63))
    leader = s3d.at(s3d.box("leader", 26, 1, 40), x=16, y=0, z=10, rz=0)
    s3d.material(leader, "plastic", color="#1a1410")
    return s3d.group("film_canister", tin, leader)


def door_key():
    bow = s3d.torus("bow", 34, 7)
    shank = s3d.at(s3d.cylinder("shank", 6, 70), x=17, rx=0, ry=90)
    bit = s3d.at(s3d.box("bit", 10, 3, 14), x=80, z=-6)
    ring = s3d.at(s3d.torus("ring", 40, 3), x=-28)
    key = s3d.group("door_key", bow, shank, bit, ring)
    return finish(key, "brass", tarnished_metal(tile=30, seed=64))


def fuse():
    tube = s3d.cylinder("tube", 14, 40)
    s3d.material(tube, "ceramic", color="#c9c4b4")
    ends = [s3d.at(s3d.cylinder("end", 15, 7), z=z) for z in (-1, 34)]
    eg = s3d.group("ends", *ends)
    finish(eg, "brass", tarnished_metal(tile=20, seed=65))
    return s3d.group("fuse", tube, eg)


def paint_tin():
    """A tin of Father's luminous paint: dented, its lid jammed back on, green run down one side."""
    can = s3d.revolve("tin", [(0, 0), (55, 0), (57, 6), (57, 104), (60, 110), (60, 116), (0, 116)])
    s3d.dent(can, [(40, -38, 60)], 18, 4)
    handle = s3d.at(s3d.torus("tin_handle", 118, 5), z=112, rx=90)
    s3d.scale(handle, (1.0, 1.0, 0.55))
    metal = s3d.group("tin_metal", can, handle)
    finish(metal, "painted_metal", worn_paint(base="#4c4d47", under="#151513", tile=120, seed=91))
    runs = [s3d.at(s3d.wire("paint_run", [(57, 0, 112), (59, 0, 80 - i * 18), (58, 0, 40 - i * 10)], 9), rz=a) for i, a in enumerate((20, 75, 140))]
    lid = s3d.at(s3d.cylinder("paint_lid", 112, 6), z=116)
    glowing = s3d.group("tin_paint", lid, *runs)
    s3d.material(glowing, "plastic", color="#5cff9a", emission=1.5)
    return s3d.group("paint_tin", metal, glowing)


PIECES = {"paint_tin": paint_tin, "notebook": notebook, "battery": battery, "film_canister": film_canister, "door_key": door_key, "fuse": fuse}


if __name__ == "__main__":
    out_dir = sys.argv[1]
    wanted = sys.argv[2:] or list(PIECES)
    failed = []
    for name in wanted:
        s3d.empty_scene()
        try:
            s3d.export(PIECES[name](), os.path.join(out_dir, f"{name}.glb"))
            print("wrote", name)
        except Exception:
            import traceback
            traceback.print_exc()
            failed.append(name)
    print("failed:", failed)
