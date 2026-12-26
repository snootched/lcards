"""Weather layers: the frame cache on disk.

Plain files under Home Assistant's cache directory
(``.cache/lcards/weather/<layer>/<source>/``): one file per frame, named by its
data time (and run), scaled copies beside it with an ``@<width>`` suffix, and
an ``index.json`` listing them. Anything here can vanish; the cache rebuilds
from nothing.

Every function is synchronous file work and is called in an executor job,
never on the event loop. No Home Assistant imports, so node tests run this in
``python3``; Pillow (which Home Assistant ships) is imported only where a
picture is opened, and its absence is tolerated.
"""
from __future__ import annotations

import io
import json
import os
import re
import shutil
import tempfile

from . import policy

INDEX = "index.json"
_SAFE = re.compile(r"^[a-z0-9_]{1,64}$")


def feed_dir(root: str, layer: str, source: str) -> str | None:
    """The folder of one layer and source, or None for a name that is not a plain id."""
    if not _SAFE.match(layer or "") or not _SAFE.match(source or ""):
        return None
    return os.path.join(root, layer, source)


def _write_atomic(path: str, data: bytes) -> None:
    """A temporary file in the same folder, then a rename: a crash never leaves half a file."""
    folder = os.path.dirname(path)
    os.makedirs(folder, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".tmp-", dir=folder)
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise


def empty_index() -> dict:
    return {"frames": [], "last_used": None, "etag": None, "modified": None}


def _rebuild(folder: str) -> dict:
    """An index made from the file names, for a missing or unreadable one."""
    index = empty_index()
    try:
        names = os.listdir(folder)
    except OSError:
        return index
    for name in names:
        parsed = policy.parse_frame_file(name)
        if parsed is None or parsed[2] is not None:
            continue
        time, run, _, ext = parsed
        try:
            stat = os.stat(os.path.join(folder, name))
        except OSError:
            continue
        # (rebuilt: the manager gives the frame its feed's extent, which a file name does not carry)
        index["frames"].append({**policy.frame_record(time, run, "observed", stat.st_mtime, stat.st_size, ext), "rebuilt": True})
    index["frames"].sort(key=lambda f: f["time"])
    return index


def read_index(folder: str) -> dict:
    """The folder's index; rebuilt from the file names when it is missing or unreadable."""
    try:
        with open(os.path.join(folder, INDEX), encoding="utf-8") as fh:
            raw = json.load(fh)
    except (OSError, ValueError):
        return _rebuild(folder)
    if not isinstance(raw, dict) or not isinstance(raw.get("frames"), list):
        return _rebuild(folder)
    index = empty_index()
    for f in raw["frames"]:
        if isinstance(f, dict) and isinstance(f.get("time"), (int, float)) and f.get("ext") in policy.CONTENT_TYPES:
            index["frames"].append(policy.frame_record(
                float(f["time"]), f.get("run") if isinstance(f.get("run"), (int, float)) else None,
                str(f.get("basis") or "observed"), f.get("fetched") or 0, int(f.get("bytes") or 0), f["ext"],
                bool(f.get("empty")), f.get("etag") if isinstance(f.get("etag"), str) else None,
                # (the box it covers: without it a regional picture would be drawn over the whole globe)
                policy.extent_of({"extent": "coverage", "coverage": f.get("extent")}),
            ))
    index["frames"].sort(key=lambda f: f["time"])
    for key in ("last_used", "etag", "modified"):
        if isinstance(raw.get(key), (int, float, str)):
            index[key] = raw[key]
    return index


def write_index(folder: str, index: dict) -> None:
    _write_atomic(os.path.join(folder, INDEX), json.dumps(index, separators=(",", ":")).encode())


def frame_path(folder: str, frame: dict, width=None) -> str:
    return os.path.join(folder, policy.frame_file(frame["time"], frame.get("run"), frame["ext"], width))


def _remove_files(folder: str, frame: dict) -> None:
    """A frame's file and its scaled copies."""
    base = policy.frame_file(frame["time"], frame.get("run"), frame["ext"])[: -len(frame["ext"]) - 1]
    try:
        names = os.listdir(folder)
    except OSError:
        return
    for name in names:
        if name == f"{base}.{frame['ext']}" or name.startswith(base + "@"):
            try:
                os.remove(os.path.join(folder, name))
            except OSError:
                pass


def store_frame(folder: str, index: dict, frame: dict, data: bytes | None) -> dict:
    """Put a frame in the folder and the index (replacing one of the same time), and write the index.

    ``data`` None records the frame without a file (an empty frame).
    """
    for old in [f for f in index["frames"] if f["time"] == frame["time"]]:
        _remove_files(folder, old)
        index["frames"].remove(old)
    if data is not None:
        _write_atomic(frame_path(folder, frame), data)
    index["frames"].append(frame)
    index["frames"].sort(key=lambda f: f["time"])
    write_index(folder, index)
    return index


def drop_frames(folder: str, index: dict, drops: list) -> dict:
    """Delete frames by ``(time, run)`` and write the index."""
    gone = {(t, r) for t, r in drops}
    for frame in [f for f in index["frames"] if (f["time"], f.get("run")) in gone]:
        _remove_files(folder, frame)
        index["frames"].remove(frame)
    write_index(folder, index)
    return index


def clear(folder: str) -> None:
    """Delete every frame of a folder; the folder and an empty index stay."""
    try:
        names = os.listdir(folder)
    except OSError:
        return
    for name in names:
        if policy.parse_frame_file(name) is not None or name.startswith(".tmp-"):
            try:
                os.remove(os.path.join(folder, name))
            except OSError:
                pass
    try:
        write_index(folder, empty_index())
    except OSError:
        pass


def legend_path(root: str, layer: str, ext: str) -> str | None:
    """Where a layer's legend picture is kept (beside its sources' folders), or None for a bad name."""
    if not _SAFE.match(layer or "") or ext not in policy.CONTENT_TYPES:
        return None
    return os.path.join(root, layer, f"legend.{ext}")


def read_legend(root: str, layer: str) -> tuple[bytes, str, float] | None:
    """A cached legend as (bytes, ext, modified time), or None."""
    for ext in policy.CONTENT_TYPES:
        path = legend_path(root, layer, ext)
        if path and os.path.exists(path):
            try:
                with open(path, "rb") as fh:
                    return fh.read(), ext, os.path.getmtime(path)
            except OSError:
                return None
    return None


def write_legend(root: str, layer: str, ext: str, data: bytes) -> None:
    path = legend_path(root, layer, ext)
    if path:
        _write_atomic(path, data)


def read_all(root: str) -> dict:
    """Every index under the root, as ``{(layer, source): index}``."""
    out: dict = {}
    try:
        layers = os.listdir(root)
    except OSError:
        return out
    for layer in layers:
        if not _SAFE.match(layer):
            continue
        try:
            sources = os.listdir(os.path.join(root, layer))
        except OSError:
            continue
        for source in sources:
            folder = feed_dir(root, layer, source)
            if folder and os.path.isdir(folder):
                out[(layer, source)] = read_index(folder)
    return out


def folder_size(folder: str) -> tuple[int, int]:
    """(files, bytes) of everything in a folder."""
    files = size = 0
    try:
        with os.scandir(folder) as entries:
            for entry in entries:
                if entry.is_file(follow_symlinks=False):
                    files += 1
                    size += entry.stat(follow_symlinks=False).st_size
    except OSError:
        pass
    return files, size


def left_over(root: str, known) -> list:
    """Feed folders that belong to no feed any more: ``[{"layer", "source", "files", "bytes"}]``.

    ``known`` holds the (layer, source) pairs of the catalogue, the user's own
    layers counted in whether they are allowed or not. A folder is left behind
    by a layer that was removed while Home Assistant could not delete it, or by
    a catalogue that dropped a source.
    """
    out: list = []
    try:
        layers = sorted(os.listdir(root))
    except OSError:
        return out
    for layer in layers:
        if not _SAFE.match(layer) or layer == "areas":
            continue
        try:
            sources = sorted(os.listdir(os.path.join(root, layer)))
        except OSError:
            continue
        for source in sources:
            folder = feed_dir(root, layer, source)
            if not folder or not os.path.isdir(folder) or (layer, source) in known:
                continue
            files, size = folder_size(folder)
            out.append({"layer": layer, "source": source, "files": files, "bytes": size})
    return out


def remove_folder(root: str, layer: str, source: str) -> bool:
    """Delete a feed's folder and everything in it; its layer's folder too once that is empty."""
    folder = feed_dir(root, layer, source)
    if not folder or not os.path.isdir(folder):
        return False
    shutil.rmtree(folder, ignore_errors=True)
    try:
        os.rmdir(os.path.dirname(folder))
    except OSError:
        pass
    return not os.path.isdir(folder)


def read_stats(root: str):
    """The counters file as written, or None."""
    try:
        with open(os.path.join(root, "stats.json"), encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return None


def write_stats(root: str, text: str) -> None:
    try:
        os.makedirs(root, exist_ok=True)
        _write_atomic(os.path.join(root, "stats.json"), text.encode("utf-8"))
    except OSError:
        pass


def read_frame(folder: str, frame: dict, width=None) -> bytes | None:
    """A frame's bytes, scaled to ``width`` when asked (the copy is made once and kept beside it)."""
    path = frame_path(folder, frame)
    if width:
        scaled = frame_path(folder, frame, width)
        if not os.path.exists(scaled):
            made = _scale(path, width, frame["ext"])
            if made is None:
                width = None
            else:
                _write_atomic(scaled, made)
        if width:
            path = scaled
    try:
        with open(path, "rb") as fh:
            return fh.read()
    except OSError:
        return None


def _scale(path: str, width: int, ext: str) -> bytes | None:
    try:
        from PIL import Image  # noqa: PLC0415 - only where a picture is opened
    except ImportError:
        return None
    try:
        with Image.open(path) as img:
            if img.width <= width:
                return None
            height = max(1, round(img.height * width / img.width))
            out = io.BytesIO()
            img.resize((width, height), Image.LANCZOS).save(out, format={"png": "PNG", "jpg": "JPEG", "webp": "WEBP"}[ext])
            return out.getvalue()
    except Exception:  # noqa: BLE001 - a picture that will not open is served as it is
        return None


def inspect(data: bytes, max_pixels: int = 4096 * 2048) -> tuple[bool, bool]:
    """(decodes as a picture, is fully transparent). Without Pillow the first bytes decide, and nothing is empty."""
    if policy.picture_type(data[:16]) is None:
        return False, False
    try:
        from PIL import Image  # noqa: PLC0415
    except ImportError:
        return True, False
    try:
        with Image.open(io.BytesIO(data)) as img:
            if img.width * img.height > max_pixels:
                return False, False
            img.load()
            if img.mode in ("RGBA", "LA") or "transparency" in img.info:
                alpha = img.convert("RGBA").getchannel("A")
                return True, alpha.getextrema()[1] == 0
            return True, False
    except Exception:  # noqa: BLE001 - anything Pillow refuses is not a frame
        return False, False
