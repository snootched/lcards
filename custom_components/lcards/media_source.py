"""Media Source platform for LCARdS.

Exposes the bundled ``images/``, ``sounds/``, ``msd/`` (builtin ship
blueprint SVGs) and ``models/`` (built-in 3D models) directories — already
served read-only via the ``/{DOMAIN}`` static path registered in frontend.py —
as a browsable "LCARdS" folder in Home Assistant's native media browser
(sidebar panel, any media-picker dialog, every ``ha-selector`` of type
``media``). Beside them, "My models": the user's own glTF files in
``MY_MODELS_DIR`` (served on ``MY_MODELS_URL``). Home Assistant's own media
library only holds audio, video and images, so this is where a media picker
finds 3D models (``accept: ['model/*']``). "My fonts" lists the user's own
copies of bring-your-own fonts in ``MY_FONTS_DIR`` (served on ``MY_FONTS_URL``),
so they can see what they have added.

This is auto-discovered by HA's own ``media_source`` integration via its
generic "integration platform" scan (see
``homeassistant/components/media_source/__init__.py`` ->
``async_process_integration_platforms``) the moment this module exists —
no manifest.json changes or explicit registration call are required.

Read-only by design: the bundled files ship with the integration, and the
user copies their own models and fonts into the folders themselves (File editor, Samba),
so there is no upload/delete machinery here (contrast with HA core's
``local_source.py``, which manages a writable directory).
"""
from __future__ import annotations

import logging
import mimetypes
from pathlib import Path

from homeassistant.components.media_player import BrowseError, MediaClass
from homeassistant.components.media_source import (
    BrowseMediaSource,
    MediaSource,
    MediaSourceItem,
    PlayMedia,
    Unresolvable,
)
from homeassistant.core import HomeAssistant

from .const import DOMAIN, MY_FONTS_DIR, MY_FONTS_URL, MY_MODELS_DIR, MY_MODELS_URL

_LOGGER = logging.getLogger(__name__)

# Top-level browsable directories. The bundled ones are served by the /{DOMAIN}
# static path registered in frontend.py; the my_* roots are the user's folders
# (_USER_ROOTS: directory, URL), which updates never touch.
_ROOT_DIRS = ("images", "sounds", "msd", "models", "my_models", "my_fonts")
_USER_ROOTS = {"my_models": (MY_MODELS_DIR, MY_MODELS_URL), "my_fonts": (MY_FONTS_DIR, MY_FONTS_URL)}
_ROOT_TITLES = {
    "images": "Images", "sounds": "Sounds", "msd": "Ship Blueprints", "models": "Models",
    "my_models": "My models", "my_fonts": "My fonts",
}
_ROOT_MEDIA_CLASS = {
    "images": MediaClass.IMAGE, "sounds": MediaClass.MUSIC, "msd": MediaClass.IMAGE,
    "models": MediaClass.APP, "my_models": MediaClass.APP, "my_fonts": MediaClass.APP,
}
# Which files each root lists, by the first part of their MIME type
_ROOT_KINDS = {
    "images": ("image",), "sounds": ("audio",), "msd": ("image",), "models": ("model",),
    "my_models": ("model",), "my_fonts": ("font",),
}
# glTF and font types, not in every Python's mimetypes table
_EXTRA_TYPES = {
    ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
    ".ttf": "font/ttf", ".otf": "font/otf", ".woff": "font/woff", ".woff2": "font/woff2",
}


def _mime_type(path: Path) -> str | None:
    """The MIME type of a file: glTF and fonts by extension, the rest from mimetypes."""
    return _EXTRA_TYPES.get(path.suffix.lower()) or mimetypes.guess_type(path.name)[0]


async def async_get_media_source(hass: HomeAssistant) -> LCARdSMediaSource:
    """Set up the LCARdS media source."""
    _LOGGER.debug("LCARdS: media source registered — bundled images/sounds browsable via HA media")
    return LCARdSMediaSource(hass)


class LCARdSMediaSource(MediaSource):
    """Expose LCARdS's bundled images/sounds as a browsable HA media source."""

    name = "LCARdS"

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize the LCARdS media source."""
        super().__init__(DOMAIN)
        self.hass = hass
        self._base_dir = Path(hass.config.path(f"custom_components/{DOMAIN}")).resolve()
        self._user_dirs = {root: Path(hass.config.path(path)).resolve() for root, (path, _) in _USER_ROOTS.items()}

    def _root_dir(self, root: str) -> Path:
        """The directory a root browses: one of the user's folders, or a bundled one."""
        return self._user_dirs.get(root) or self._base_dir / root

    @staticmethod
    def _url(identifier: str) -> str:
        """The URL a file is served on."""
        root, _, rest = identifier.partition("/")
        return f"{_USER_ROOTS[root][1]}/{rest}" if root in _USER_ROOTS else f"/{DOMAIN}/{identifier}"

    async def async_resolve_media(self, item: MediaSourceItem) -> PlayMedia:
        """Resolve an identifier to a playable/displayable URL."""
        path = await self.hass.async_add_executor_job(self._validate_file, item.identifier)
        mime_type = _mime_type(path)
        if not mime_type:
            raise Unresolvable(f"Could not determine MIME type for {item.identifier}")
        return PlayMedia(url=self._url(item.identifier), mime_type=mime_type)

    async def async_browse_media(self, item: MediaSourceItem) -> BrowseMediaSource:
        """Browse the LCARdS bundled asset tree."""
        return await self.hass.async_add_executor_job(self._browse, item.identifier)

    # -- browsing (runs in executor thread — filesystem I/O) -----------------

    def _browse(self, identifier: str | None) -> BrowseMediaSource:
        """Browse a single identifier, dispatching root vs. subdirectory."""
        if not identifier:
            return self._browse_root()

        root = identifier.split("/", 1)[0]
        if root not in _ROOT_DIRS:
            raise BrowseError(f"Unknown LCARdS media root: {root}")

        root_dir = self._root_dir(root).resolve()
        full_dir = (root_dir / identifier.partition("/")[2]).resolve()
        try:
            full_dir.relative_to(root_dir)
        except ValueError as err:
            raise BrowseError("Invalid path") from err
        if not full_dir.is_dir():
            raise BrowseError(f"LCARdS media path not found: {identifier}")

        return self._build_directory_node(identifier, full_dir, root)

    def _browse_root(self) -> BrowseMediaSource:
        """Build the "LCARdS" root node — Images / Sounds / ... / My models categories."""
        base = BrowseMediaSource(
            domain=self.domain,
            identifier=None,
            media_class=MediaClass.DIRECTORY,
            media_content_type="",
            title=self.name,
            can_play=False,
            can_expand=True,
            children_media_class=MediaClass.DIRECTORY,
        )
        base.children = [
            self._build_directory_node(root, self._root_dir(root), root)
            for root in _ROOT_DIRS
            if self._root_dir(root).is_dir()
        ]
        return base

    def _build_directory_node(self, identifier: str, full_dir: Path, root: str) -> BrowseMediaSource:
        """Build a directory node with one level of (file or subfolder) children."""
        children_class = _ROOT_MEDIA_CLASS.get(root, MediaClass.DIRECTORY)
        title = _ROOT_TITLES.get(identifier, full_dir.name.replace("_", " ").title())

        # media_content_type="" (not None) — the frontend's accept-filter calls
        # .toLowerCase() on every child's media_content_type before its own null
        # check, so a None here crashes ha-media-player-browse.ts when browsing
        # with an `accept` filter set (as LCARdS's own media pickers do).
        node = BrowseMediaSource(
            domain=self.domain,
            identifier=identifier,
            media_class=MediaClass.DIRECTORY,
            media_content_type="",
            title=title,
            can_play=False,
            can_expand=True,
            children_media_class=children_class,
        )

        children: list[BrowseMediaSource] = []
        for child in sorted(full_dir.iterdir(), key=lambda p: p.name.lower()):
            if child.name.startswith("."):
                continue
            child_identifier = f"{identifier}/{child.name}"

            if child.is_dir():
                children.append(self._build_directory_node(child_identifier, child, root))
                continue

            mime_type = _mime_type(child)
            if not mime_type or mime_type.split("/", 1)[0] not in _ROOT_KINDS[root]:
                continue

            children.append(
                BrowseMediaSource(
                    domain=self.domain,
                    identifier=child_identifier,
                    media_class=children_class,
                    media_content_type=mime_type,
                    title=child.stem.replace("_", " ").title(),
                    can_play=mime_type.startswith("audio/"),
                    can_expand=False,
                    thumbnail=self._url(child_identifier) if mime_type.startswith("image/") else None,
                )
            )

        node.children = children
        return node

    def _validate_file(self, identifier: str) -> Path:
        """Resolve *identifier* to a real file path, guarding against traversal."""
        if not identifier:
            raise Unresolvable("Empty identifier")
        root, _, rest = identifier.partition("/")
        if root not in _ROOT_DIRS:
            raise Unresolvable(f"Unknown LCARdS media root: {identifier}")

        root_dir = self._root_dir(root).resolve()
        full_path = (root_dir / rest).resolve()
        try:
            full_path.relative_to(root_dir)
        except ValueError as err:
            raise Unresolvable("Invalid path") from err

        if not full_path.is_file():
            raise Unresolvable(f"File not found: {identifier}")

        return full_path
