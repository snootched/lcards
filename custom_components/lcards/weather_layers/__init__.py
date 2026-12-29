"""Weather layers: pictures of the weather, fetched once on the server and shared.

The package fetches the layers an administrator enabled, while a display is
using them, keeps their frames in Home Assistant's cache directory and serves
them to every display from there, so no display contacts a weather provider.
The formats are a public contract: doc/development/weather-contract.md.

Named ``weather_layers`` and not ``weather``: a module of that name inside an
integration is, by Home Assistant's convention, its weather entity platform.

Nothing from Home Assistant is imported at the top of this file, so the pure
modules (policy.py, cache.py) can be loaded by node tests in ``python3``.
"""
from __future__ import annotations

CAPABILITY = "weather_layers"
# The layer endpoint takes ?peek=1: the newest cached picture, without marking the layer as used.
PEEK_CAPABILITY = "weather_peek"
# The areas endpoint takes ?peek=1 too (the areas held, without marking the feed as used), and the
# feed list says whether a feed is in use, on how many displays, and when it is checked next.
AREAS_PEEK_CAPABILITY = "weather_areas_peek"
# A feed can be made of an entity's alerts (settings/set takes entity_areas), and a feed says which alerts wait for an outline
AREAS_ENTITY_CAPABILITY = "weather_areas_entity"


def async_register(hass) -> None:
    """Register the endpoint views. Once, from ``async_setup``."""
    from .views import async_register_weather_views  # noqa: PLC0415

    async_register_weather_views(hass)


async def async_setup_weather_layers(hass) -> None:
    """Start the manager. From ``async_setup_entry``."""
    from . import catalogue  # noqa: PLC0415
    from .manager import DATA, EVENT, WeatherManager  # noqa: PLC0415

    if hass.data.get(DATA) is not None:
        return
    loaded = await hass.async_add_executor_job(catalogue.load, hass.config.config_dir)
    manager = WeatherManager(hass, loaded, hass.config.cache_path("lcards", "weather"))
    await manager.async_start()
    hass.data[DATA] = manager
    # A page that was open through a reload holds its layers in the manager that has gone:
    # it is told to hold them again, and to read what this one has.
    hass.bus.async_fire(EVENT, {"action": "weather_started"})


async def async_unload_weather_layers(hass) -> None:
    """Stop the manager and its tasks. From ``async_unload_entry``."""
    from .manager import DATA  # noqa: PLC0415

    manager = hass.data.pop(DATA, None)
    if manager is not None:
        await manager.async_stop()
