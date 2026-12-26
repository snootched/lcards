"""Weather layers: tile stitching and Web Mercator to equirectangular.

Only user layers need this: every built-in source returns an equirectangular
picture. Mercator and equirectangular share the same linear longitude, so the
conversion only moves rows; which row goes where is worked out in policy.py
(``row_edges``), and Pillow, which Home Assistant ships, moves them here with
one ``Image.transform`` over a mesh of bands one row high (bands of eight rows
were measured 1.3 source rows off; one row is 0.02).

Blocking: call in an executor job. No Home Assistant imports.
"""
from __future__ import annotations

import io

from . import policy


def _open(data: bytes):
    from PIL import Image  # noqa: PLC0415 - only where a picture is opened

    img = Image.open(io.BytesIO(data))
    img.load()
    return img.convert("RGBA")


def stitch(tiles: dict, plan: dict):
    """The tiles of one frame as one picture; a tile that is missing or does not decode stays transparent.

    ``tiles`` maps (x, y) to the tile's bytes. Returns (picture, tiles placed).
    """
    from PIL import Image  # noqa: PLC0415

    out = Image.new("RGBA", (plan["width"], plan["height"]), (0, 0, 0, 0))
    placed = 0
    size = plan["tile"]
    for (x, y), data in tiles.items():
        if not data:
            continue
        try:
            tile = _open(data)
        except Exception:  # noqa: BLE001 - one bad tile does not lose the frame
            continue
        if tile.size != (size, size):
            if tile.width > policy.MAX_SIDE or tile.height > policy.MAX_SIDE:
                continue
            tile = tile.resize((size, size), Image.BILINEAR)
        out.paste(tile, ((x - plan["x0"]) * size, (y - plan["y0"]) * size))
        placed += 1
    return out, placed


def to_equirectangular(source, plan: dict, box: list, size: list) -> bytes:
    """A Web Mercator picture as an equirectangular PNG of ``size`` over ``box`` (west, south, east, north).

    ``plan`` says what ``source`` covers: ``west`` and ``east`` in degrees,
    ``top`` and ``bottom`` in Mercator y. Rows Mercator does not reach
    (beyond 85.05 degrees) and anything outside the source are transparent.
    """
    from PIL import Image  # noqa: PLC0415

    width, height = int(size[0]), int(size[1])
    west, south, east, north = box
    edges = policy.row_edges(height, south, north, plan["top"], plan["bottom"], source.height)
    left, right = policy.column_span(west, east, plan["west"], plan["east"], source.width)
    mesh = []
    for row in range(height):
        above, below = edges[row], edges[row + 1]
        if above is None or below is None:
            continue
        # (the quad's corners in the source: top left, bottom left, bottom right, top right)
        mesh.append(((0, row, width, row + 1), (left, above, left, below, right, below, right, above)))
    out = source.transform((width, height), Image.MESH, mesh, Image.BILINEAR) if mesh else Image.new("RGBA", (width, height), (0, 0, 0, 0))
    # (what the mesh did not cover, and anything read from outside the source, is clear)
    held = io.BytesIO()
    out.save(held, format="PNG")
    return held.getvalue()


def tiles_to_frame(tiles: dict, plan: dict, box: list, size: list) -> tuple[bytes | None, int]:
    """(the frame as PNG bytes, tiles that decoded). None when no tile decoded."""
    picture, placed = stitch(tiles, plan)
    if not placed:
        return None, 0
    return to_equirectangular(picture, plan, box, size), placed


def picture_to_frame(data: bytes, plan: dict, box: list, size: list) -> bytes | None:
    """One Web Mercator picture (an ``image`` or ``wms`` source) as an equirectangular PNG, or None when it does not decode."""
    try:
        source = _open(data)
    except Exception:  # noqa: BLE001
        return None
    if source.width * source.height > policy.MAX_SIDE * policy.MAX_SIDE:
        return None
    return to_equirectangular(source, plan, box, size)


def preview(data: bytes, width: int = 1024) -> tuple[bytes, int, int] | None:
    """A frame made small for a look at it: (PNG bytes, the frame's own width, its height), or None when it does not decode."""
    try:
        source = _open(data)
    except Exception:  # noqa: BLE001
        return None
    full = (source.width, source.height)
    if source.width > width:
        source = source.resize((width, max(1, round(source.height * width / source.width))))
    held = io.BytesIO()
    source.save(held, format="PNG")
    return held.getvalue(), full[0], full[1]
