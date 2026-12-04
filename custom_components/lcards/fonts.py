"""The LCARdS font manager's logic: no Home Assistant imports, so node tests run it
in python3 (tests/support/fonts.test.js), like device_access.py and palette.py.

The fonts record (LCARdS storage key ``fonts``) says which files in the user's fonts
folder (/config/www/lcards/fonts/, served at /lcards-user/fonts/) are which font:

    {"version": 1, "revision": 7, "fonts": {
        "lcards_tungsten": {                       # a bring-your-own (BYOF) key
            "aliases": ["Tungsten"],
            "faces": [{"file": "Tungsten-Medium.woff2", "weight": 400, "style": "normal"}],
            "metrics": {"size_adjust": 120, "ascent": 96, "descent": 12.5}},
        "lcards_user_okuda": {                     # the user's own font
            "name": "Okuda", "aliases": [], "faces": [...]}}}

``fonts_css()`` turns it into the stylesheet every page links (/api/lcards/fonts.css):
one @font-face per face, under the key and under each alias. A record that fails
``clean_record()`` is never stored; one changed by hand is cleaned again on read.

Also here: the folder rules (``safe_file_name``, ``font_kind``) and reading a font
file's family, weight and style (``read_font_meta``) for TTF, OTF, WOFF and, when
the brotli module is installed, WOFF2.
"""
from __future__ import annotations

import os
import re
import struct
import zlib
from typing import Any
from urllib.parse import quote

RECORD_VERSION = 1
FONT_EXTENSIONS = (".ttf", ".otf", ".woff", ".woff2")
MAX_FONT_BYTES = 10 * 1024 * 1024
MAX_FACES = 16
MAX_ALIASES = 8
USER_KEY_PREFIX = "lcards_user_"
USER_KEY_RE = re.compile(r"^lcards_user_[a-z0-9_]{1,40}$")
ALIAS_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 \-]{0,39}$")
GENERIC_FAMILIES = frozenset({
    "serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif",
    "ui-sans-serif", "ui-monospace", "ui-rounded", "emoji", "math", "fangsong",
    "inherit", "initial", "unset", "revert", "revert-layer", "default",
})
STYLES = ("normal", "italic")
# CSS descriptor and (min, max) in percent, per metrics key.
METRICS = {
    "size_adjust": ("size-adjust", 50, 200),
    "ascent": ("ascent-override", 0, 150),
    "descent": ("descent-override", 0, 150),
    "line_gap": ("line-gap-override", 0, 150),
}
_MAGIC = {
    b"\x00\x01\x00\x00": "truetype",
    b"true": "truetype",
    b"OTTO": "opentype",
    b"wOFF": "woff",
    b"wOF2": "woff2",
}


class RecordError(ValueError):
    """A fonts record that can't be saved; the message says why, in plain words."""


# ---------------------------------------------------------------------------
# Files
# ---------------------------------------------------------------------------

def font_kind(head: bytes) -> str | None:
    """The font format from a file's first four bytes, or None (``ttcf`` collections too)."""
    return _MAGIC.get(bytes(head[:4]))


def safe_file_name(name: Any) -> str | None:
    """A file name safe to keep in the fonts folder, or None.

    Only the base name; letters, digits, space, dot, underscore and hyphen; no
    leading dot; at most 100 characters; a font extension.
    """
    if not isinstance(name, str):
        return None
    base = re.split(r"[\\/]", name)[-1].strip()
    base = re.sub(r"[^A-Za-z0-9 ._-]", "", base).lstrip(". ")
    if not base or len(base) > 100 or base in (".", ".."):
        return None
    if not base.lower().endswith(FONT_EXTENSIONS):
        return None
    return base


def is_bare_file_name(name: Any) -> bool:
    """True for a name ``safe_file_name`` keeps as it is (what a record may hold)."""
    return isinstance(name, str) and safe_file_name(name) == name


def inside(folder: str, name: str) -> str | None:
    """The full path of ``name`` in ``folder``, or None when it would leave it."""
    root = os.path.realpath(folder)
    path = os.path.realpath(os.path.join(root, name))
    return path if os.path.dirname(path) == root else None


def list_folder(folder: str) -> dict[str, dict[str, Any]]:
    """The font files in the folder: ``{name: {"size", "mtime"}}`` (no font data read)."""
    out: dict[str, dict[str, Any]] = {}
    try:
        entries = list(os.scandir(folder))
    except OSError:
        return out
    for entry in entries:
        if not entry.is_file() or not entry.name.lower().endswith(FONT_EXTENSIONS):
            continue
        try:
            st = entry.stat()
        except OSError:
            continue
        out[entry.name] = {"size": st.st_size, "mtime": int(st.st_mtime)}
    return out


# ---------------------------------------------------------------------------
# Font metadata
# ---------------------------------------------------------------------------

def _sfnt_tables(data: bytes) -> dict[str, bytes]:
    """The name, OS/2 and head tables of a TTF/OTF, WOFF or WOFF2 file."""
    want = {b"name", b"OS/2", b"head"}
    kind = font_kind(data)
    tables: dict[str, bytes] = {}
    if kind in ("truetype", "opentype"):
        (num,) = struct.unpack_from(">H", data, 4)
        for i in range(num):
            tag, _c, off, length = struct.unpack_from(">4sIII", data, 12 + 16 * i)
            if tag in want:
                tables[tag.decode()] = data[off:off + length]
    elif kind == "woff":
        (num,) = struct.unpack_from(">H", data, 12)
        for i in range(num):
            tag, off, comp, orig, _c = struct.unpack_from(">4sIIII", data, 44 + 20 * i)
            if tag in want:
                raw = data[off:off + comp]
                tables[tag.decode()] = zlib.decompress(raw) if comp < orig else raw
    elif kind == "woff2":
        tables = _woff2_tables(data, want)
    return tables


_WOFF2_TAGS = [
    "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca",
    "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea",
    "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL",
    "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar",
    "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat",
    "Gloc", "Feat", "Sill",
]


def _woff2_tables(data: bytes, want: set[bytes]) -> dict[str, bytes]:
    """name, OS/2 and head from a WOFF2 file (needs the brotli module; none of the
    three is ever transformed, so they're read straight from the decompressed stream)."""
    import brotli  # noqa: PLC0415 (optional: Home Assistant usually has it)

    (num,) = struct.unpack_from(">H", data, 12)
    (comp_size,) = struct.unpack_from(">I", data, 20)
    pos = 48
    entries = []
    for _ in range(num):
        flags = data[pos]
        pos += 1
        if flags & 0x3F == 0x3F:
            tag = data[pos:pos + 4].decode("latin-1")
            pos += 4
        else:
            tag = _WOFF2_TAGS[flags & 0x3F]
        orig, pos = _base128(data, pos)
        transform = (flags >> 6) & 3
        length = orig
        if (tag in ("glyf", "loca") and transform == 0) or (tag not in ("glyf", "loca") and transform != 0):
            length, pos = _base128(data, pos)
        entries.append((tag, length))
    stream = brotli.decompress(data[pos:pos + comp_size])
    tables: dict[str, bytes] = {}
    off = 0
    for tag, length in entries:
        if tag.encode("latin-1") in want:
            tables[tag] = stream[off:off + length]
        off += length
    return tables


def _base128(data: bytes, pos: int) -> tuple[int, int]:
    value = 0
    for _ in range(5):
        b = data[pos]
        pos += 1
        value = (value << 7) | (b & 0x7F)
        if not b & 0x80:
            return value, pos
    raise ValueError("bad UIntBase128")


def _names(table: bytes) -> dict[int, str]:
    """Name IDs 1, 2, 16 and 17, preferring Windows English, then Mac Roman."""
    _fmt, count, string_off = struct.unpack_from(">HHH", table, 0)
    found: dict[int, tuple[int, str]] = {}
    for i in range(count):
        plat, enc, lang, nid, length, off = struct.unpack_from(">HHHHHH", table, 6 + 12 * i)
        if nid not in (1, 2, 16, 17):
            continue
        raw = table[string_off + off:string_off + off + length]
        if plat == 3 and enc in (0, 1, 10):
            rank, text = (0 if lang == 0x409 else 1), raw.decode("utf-16-be", "replace")
        elif plat == 0:
            rank, text = 2, raw.decode("utf-16-be", "replace")
        elif plat == 1 and enc == 0:
            rank, text = 3, raw.decode("latin-1")
        else:
            continue
        if nid not in found or rank < found[nid][0]:
            found[nid] = (rank, text.strip())
    return {nid: text for nid, (_r, text) in found.items()}


def read_font_meta(data: bytes) -> dict[str, Any]:
    """``{"family", "subfamily", "weight", "style"}`` from a font file's bytes.

    Values the file doesn't give (or can't be read: WOFF2 without brotli, a damaged
    file) are None; never raises.
    """
    meta: dict[str, Any] = {"family": None, "subfamily": None, "weight": None, "style": None}
    try:
        tables = _sfnt_tables(data)
    except Exception:  # noqa: BLE001 (a bad or unsupported file: no metadata)
        return meta
    try:
        if "name" in tables:
            names = _names(tables["name"])
            meta["family"] = names.get(16) or names.get(1)
            meta["subfamily"] = names.get(17) or names.get(2)
        italic = False
        if "OS/2" in tables and len(tables["OS/2"]) >= 64:
            (weight,) = struct.unpack_from(">H", tables["OS/2"], 4)
            (fs_sel,) = struct.unpack_from(">H", tables["OS/2"], 62)
            meta["weight"] = weight if 1 <= weight <= 1000 else None
            italic = bool(fs_sel & 1)
        if "head" in tables and len(tables["head"]) >= 46:
            (mac_style,) = struct.unpack_from(">H", tables["head"], 44)
            italic = italic or bool(mac_style & 2)
        if meta["family"] or meta["weight"]:
            meta["style"] = "italic" if italic else "normal"
    except Exception:  # noqa: BLE001
        pass
    return meta


def describe_file(path: str, cache: dict | None = None) -> dict[str, Any]:
    """A file in the fonts folder for the Fonts tab: kind, validity and metadata.

    ``cache`` (a dict the caller keeps) skips files whose size and mtime are unchanged.
    """
    name = os.path.basename(path)
    st = os.stat(path)
    key = (name, st.st_size, int(st.st_mtime))
    if cache is not None and key in cache:
        return cache[key]
    info: dict[str, Any] = {"file": name, "size": st.st_size, "mtime": int(st.st_mtime)}
    error = None
    if st.st_size > MAX_FONT_BYTES:
        kind, meta, error = None, {}, "too_large"
    else:
        with open(path, "rb") as fh:
            data = fh.read()
        kind = font_kind(data)
        if data[:4] == b"ttcf":
            error = "collection"
        elif kind is None:
            error = "not_a_font"
        meta = read_font_meta(data) if kind else {}
    info.update({
        "kind": kind, "valid": error is None, "native": kind in ("truetype", "opentype"),
        "family": meta.get("family"), "subfamily": meta.get("subfamily"),
        "weight": meta.get("weight"), "style": meta.get("style"),
    })
    if error:
        info["error"] = error
    if cache is not None:
        cache[key] = info
    return info


# ---------------------------------------------------------------------------
# The record
# ---------------------------------------------------------------------------

def empty_record() -> dict[str, Any]:
    return {"version": RECORD_VERSION, "revision": 0, "fonts": {}}


def reserved_family_names(manifest: dict[str, Any]) -> set[str]:
    """Lower-case names an alias may not take: every built-in key, and the display
    names of the fonts LCARdS ships (so an upload never replaces Antonio by name)."""
    names = {k.lower() for k in manifest}
    names |= {str(f.get("displayName", "")).lower() for f in manifest.values() if f.get("status") == "shipped"}
    names.discard("")
    return names


def byof_keys(manifest: dict[str, Any]) -> set[str]:
    return {k for k, f in manifest.items() if f.get("status") == "byof"}


def slug_key(name: str, taken: set[str] | frozenset[str] = frozenset()) -> str:
    """A new user font key from a display name: ``lcards_user_<slug>``, unique with ``_2``...

    The same rule as src/utils/font-settings.js (the Fonts tab makes keys with it).
    """
    slug = re.sub(r"[^a-z0-9]+", "_", str(name).lower()).strip("_")[:40].strip("_") or "font"
    key = f"{USER_KEY_PREFIX}{slug}"
    n = 2
    while key in taken:
        suffix = f"_{n}"
        key = f"{USER_KEY_PREFIX}{slug[:40 - len(suffix)]}{suffix}"
        n += 1
    return key


def _number(value: Any, lo: float, hi: float, what: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise RecordError(f"{what} must be a number")
    if not lo <= value <= hi:
        raise RecordError(f"{what} must be from {lo:g} to {hi:g}")
    return float(value) if isinstance(value, float) and not value.is_integer() else int(value)


def clean_record(fonts: Any, manifest: dict[str, Any], revision: int = 0) -> dict[str, Any]:
    """A saved fonts record from the ``fonts`` map the Fonts tab sends; raises RecordError.

    The same checks as src/utils/font-settings.js (the tab checks before it saves).
    """
    if not isinstance(fonts, dict):
        raise RecordError("fonts must be a map of font keys")
    byof = byof_keys(manifest)
    reserved = reserved_family_names(manifest)
    seen_aliases: dict[str, str] = {}
    standing: dict[str, str] = {}  # bring-your-own key -> the user font that stands in for it
    out: dict[str, Any] = {}
    for key, entry in fonts.items():
        if not isinstance(key, str) or not (key in byof or USER_KEY_RE.fullmatch(key)):
            raise RecordError(f"{key}: not a bring-your-own font key or a lcards_user_ key")
        if not isinstance(entry, dict):
            raise RecordError(f"{key}: must be a map")
        clean: dict[str, Any] = {}
        if key.startswith(USER_KEY_PREFIX):
            name = entry.get("name")
            if not isinstance(name, str) or not name.strip() or len(name.strip()) > 60:
                raise RecordError(f"{key}: needs a name of 1 to 60 characters")
            clean["name"] = name.strip()
        aliases = entry.get("aliases") or []
        if not isinstance(aliases, list) or len(aliases) > MAX_ALIASES:
            raise RecordError(f"{key}: at most {MAX_ALIASES} other names")
        clean_aliases = []
        for alias in aliases:
            if not isinstance(alias, str) or not ALIAS_RE.fullmatch(alias.strip()):
                raise RecordError(f"{key}: \"{alias}\": other names use 1 to 40 letters, digits, spaces and hyphens")
            alias = alias.strip()
            low = alias.lower()
            if low.startswith("lcards_"):
                raise RecordError(f"{key}: \"{alias}\": other names can't start with lcards_")
            if low in GENERIC_FAMILIES:
                raise RecordError(f"{key}: \"{alias}\" is a CSS keyword")
            if low in reserved:
                raise RecordError(f"{key}: \"{alias}\" is a font LCARdS includes")
            if low in seen_aliases:
                raise RecordError(f"{key}: \"{alias}\" is already used by {seen_aliases[low]}")
            seen_aliases[low] = key
            clean_aliases.append(alias)
        clean["aliases"] = clean_aliases
        faces = entry.get("faces") or []
        if not isinstance(faces, list) or len(faces) > MAX_FACES:
            raise RecordError(f"{key}: at most {MAX_FACES} files")
        clean_faces = []
        slots = set()
        for face in faces:
            if not isinstance(face, dict) or not is_bare_file_name(face.get("file")):
                raise RecordError(f"{key}: a file must be a font file name in the fonts folder")
            weight = int(_number(face.get("weight", 400), 1, 1000, f"{key}: weight"))
            style = face.get("style", "normal")
            if style not in STYLES:
                raise RecordError(f"{key}: style must be normal or italic")
            if (weight, style) in slots:
                raise RecordError(f"{key}: two files for weight {weight} {style}")
            slots.add((weight, style))
            clean_faces.append({"file": face["file"], "weight": weight, "style": style})
        clean["faces"] = clean_faces
        metrics = entry.get("metrics") or {}
        if not isinstance(metrics, dict):
            raise RecordError(f"{key}: metrics must be a map")
        clean_metrics = {}
        for mkey, value in metrics.items():
            if mkey not in METRICS:
                raise RecordError(f"{key}: unknown metric {mkey}")
            if value is None:
                continue
            _desc, lo, hi = METRICS[mkey]
            clean_metrics[mkey] = _number(value, lo, hi, f"{key}: {mkey}")
        if clean_metrics:
            clean["metrics"] = clean_metrics
        if key.startswith(USER_KEY_PREFIX):
            stands = entry.get("stands_in_for") or []
            if not isinstance(stands, list):
                raise RecordError(f"{key}: stands_in_for must be a list of bring-your-own font keys")
            clean_stands = []
            for target in stands:
                if target not in byof:
                    raise RecordError(f"{key}: {target} is not a bring-your-own font")
                if target in standing:
                    raise RecordError(f"{key}: {target} already uses {standing[target]}")
                standing[target] = key
                clean_stands.append(target)
            if clean_stands:
                clean["stands_in_for"] = clean_stands
        out[key] = clean
    for target, user in standing.items():
        if out.get(target, {}).get("faces"):
            raise RecordError(f"{user}: {target} has files of its own; remove them first")
    return {"version": RECORD_VERSION, "revision": revision, "fonts": out}


def read_record(stored: Any, manifest: dict[str, Any]) -> dict[str, Any]:
    """The stored record, cleaned; an unknown version or a bad record reads as empty."""
    if not isinstance(stored, dict) or stored.get("version") != RECORD_VERSION:
        return empty_record()
    try:
        return clean_record(stored.get("fonts", {}), manifest, int(stored.get("revision", 0) or 0))
    except (RecordError, TypeError, ValueError):
        return empty_record()


def files_used(record: dict[str, Any]) -> dict[str, list[str]]:
    """``{file: [keys]}``: which fonts use each file."""
    used: dict[str, list[str]] = {}
    for key, entry in record.get("fonts", {}).items():
        for face in entry.get("faces", []):
            used.setdefault(face["file"], [])
            if key not in used[face["file"]]:
                used[face["file"]].append(key)
    return used


# ---------------------------------------------------------------------------
# The stylesheet
# ---------------------------------------------------------------------------

def _css_string(value: str) -> str:
    return "'" + value.replace("\\", "\\\\").replace("'", "\\'") + "'"


def _face(family: str, srcs: list[tuple[str, str]], weight: Any, style: str, extra: list[str]) -> list[str]:
    src = ",\n         ".join(f"url({_css_string(url)}) format('{fmt}')" for url, fmt in srcs)
    return [
        "@font-face {",
        f"    font-family: {_css_string(family)};",
        f"    src: {src};",
        f"    font-weight: {weight};",
        f"    font-style: {style};",
        "    font-display: swap;",
        *extra,
        "}",
    ]


_EXT_FORMAT = {"ttf": "truetype", "otf": "opentype", "woff": "woff", "woff2": "woff2"}


def _file_url(user_url: str, name: str, files: dict[str, dict[str, Any]]) -> tuple[str, str]:
    ext = os.path.splitext(name)[1].lower().lstrip(".")
    return f"{user_url}/{quote(name)}?m={files[name]['mtime']}", _EXT_FORMAT[ext]


def fonts_css(
    record: dict[str, Any],
    files: dict[str, dict[str, Any]],
    user_url: str,
    antonio_url: str,
    byof: set[str] | frozenset[str] = frozenset(),
) -> str:
    """The user fonts stylesheet: every bring-your-own key and every user font.

    ``files`` is ``list_folder()``. A font with files: an @font-face per face (a file
    that is gone is left out), under the key and each alias, with its size and
    spacing. A bring-your-own key without one: the file named after the key if there
    is one (the old way, ``lcards_swiss_911.otf``), else Antonio, so the page never
    holds a second, competing rule for it. A user font with no file left: Antonio.
    """
    lines = [
        "/* LCARdS user fonts, made from the fonts record (LCARdS Config > Fonts). */",
        f"/* revision {int(record.get('revision', 0))} */",
    ]
    fonts = record.get("fonts", {})
    antonio = [(antonio_url, "woff2")]
    stand_in = {t: k for k, e in fonts.items() for t in e.get("stands_in_for", [])}
    for key in sorted(set(fonts) | set(byof)):
        entry = fonts.get(key, {})
        if key in stand_in and not entry.get("faces"):
            # one of the user's fonts stands in: its files, size and spacing under this key
            entry = {**fonts[stand_in[key]], "aliases": entry.get("aliases", [])}
        extra = [f"    {METRICS[m][0]}: {v:g}%;" for m, v in sorted(entry.get("metrics", {}).items())]
        faces = [f for f in entry.get("faces", []) if f["file"] in files]
        if faces:
            for face in faces:
                for family in [key, *entry.get("aliases", [])]:
                    lines += _face(family, [_file_url(user_url, face["file"], files)], face["weight"], face["style"], extra)
        elif key in byof:
            own = [f"{key}.{ext}" for ext in ("woff2", "otf", "ttf") if f"{key}.{ext}" in files]
            if own:
                # the old way (a file named after the key): its other names, size and spacing apply too
                for family in [key, *entry.get("aliases", [])]:
                    lines += _face(family, [_file_url(user_url, own[0], files), *antonio], "100 700", "normal", extra)
            else:
                lines += _face(key, antonio, "100 700", "normal", [])
        elif key.startswith(USER_KEY_PREFIX):
            lines += _face(key, antonio, "100 700", "normal", [])
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------------------
# Fonts for native apps (the LCARdS Voice Skin for Kiosk Satellite)
# ---------------------------------------------------------------------------

NATIVE_EXTENSIONS = (".ttf", ".otf")


def native_fonts(
    record: dict[str, Any],
    files: dict[str, dict[str, Any]],
    manifest: dict[str, Any],
    user_url: str,
    bundle_fonts_url: str,
    version: str,
) -> list[dict[str, Any]]:
    """Every LCARdS font an Android app can draw (TTF or OTF files), for lcards/fonts/native.

    ``[{key, name, group, faces: [{url, weight, style}], size_adjust}]`` in the order a
    picker lists them: My fonts, Bring your own, Included. A face's ``url`` is site
    relative. Each font resolves as the stylesheet does: its own files, else the user
    font standing in for it, else the file named after a bring-your-own key. Antonio
    is left out (apps ship it); a font with only WOFF or WOFF2 files too.
    """
    fonts = record.get("fonts", {})
    stand_in = {t: k for k, e in fonts.items() for t in e.get("stands_in_for", [])}
    byof = byof_keys(manifest)

    def user_faces(entry: dict[str, Any]) -> list[dict[str, Any]]:
        return [
            {"url": f"{user_url}/{quote(f['file'])}?m={files[f['file']]['mtime']}", "weight": f["weight"], "style": f["style"]}
            for f in entry.get("faces", [])
            if f["file"] in files and f["file"].lower().endswith(NATIVE_EXTENSIONS)
        ]

    def size(entry: dict[str, Any]) -> Any:
        return entry.get("metrics", {}).get("size_adjust")

    out: list[dict[str, Any]] = []
    for key in sorted((k for k in fonts if k.startswith(USER_KEY_PREFIX)), key=lambda k: fonts[k].get("name", k).lower()):
        faces = user_faces(fonts[key])
        if faces:
            out.append({"key": key, "name": fonts[key].get("name", key), "group": "My fonts", "faces": faces, "size_adjust": size(fonts[key])})
    for key in sorted(byof, key=lambda k: str(manifest[k].get("displayName", k)).lower()):
        entry = fonts.get(key, {})
        faces, metrics_from = user_faces(entry), entry
        if not faces and key in stand_in:
            faces, metrics_from = user_faces(fonts[stand_in[key]]), fonts[stand_in[key]]
        if not faces:
            own = next((f"{key}.{ext}" for ext in ("otf", "ttf") if f"{key}.{ext}" in files), None)
            if own:
                faces = [{"url": f"{user_url}/{quote(own)}?m={files[own]['mtime']}", "weight": 400, "style": "normal"}]
        if faces:
            out.append({"key": key, "name": manifest[key].get("displayName", key), "group": "Bring your own", "faces": faces, "size_adjust": size(metrics_from)})
    for key in sorted((k for k, f in manifest.items() if f.get("status") == "shipped" and k != "Antonio"),
                      key=lambda k: str(manifest[k].get("displayName", k)).lower()):
        native = [f for f in manifest[key].get("files", []) if f.lower().endswith(NATIVE_EXTENSIONS)]
        if native:
            out.append({
                "key": key, "name": manifest[key].get("displayName", key), "group": "Included",
                "faces": [{"url": f"{bundle_fonts_url}/{quote(native[0])}?v={quote(version)}", "weight": 400, "style": "normal"}],
                "size_adjust": None,
            })
    return out
