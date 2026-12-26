"""Weather layers: the settings store.

A store of its own (``.storage/lcards_weather``), not the LCARdS settings
store: the generic ``lcards/storage/get`` commands serve any global key to any
signed-in user, so a provider key kept there would be readable by everyone. No
generic storage command reaches this store, diagnostics leave it out, and the
only command that returns it masks every key (policy.masked_settings).
"""
from __future__ import annotations

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from . import policy

STORAGE_KEY = "lcards_weather"
STORAGE_VERSION = 1


class WeatherStore:
    """The settings record: which layers are enabled, their history, the chosen sources, keys, the size cap."""

    def __init__(self, hass: HomeAssistant, catalogue: dict) -> None:
        self._file: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._catalogue = catalogue
        self.settings: dict = policy.empty_settings()

    async def async_load(self) -> None:
        self.settings = policy.read_settings(await self._file.async_load(), self._catalogue)

    async def async_merge(self, changes) -> str | None:
        """Merge changes and save; returns an error text, or None."""
        merged, error = policy.merge_settings(self.settings, changes, self._catalogue)
        if merged is None:
            return error
        self.settings = merged
        await self._file.async_save(self.settings)
        return None

    async def async_save(self) -> None:
        """Save the record as it is (the manager pausing a layer)."""
        await self._file.async_save(self.settings)
