"""Weather layers: the manager end to end, without the running Home Assistant.

A development check, run by hand inside the dev container (it needs Home
Assistant's Python packages and Pillow, which the laptop lacks):

    docker exec -i -w /workspaces/homeassistant-core/config <container> python3 - < tests/ha/weather_smoke.py

It builds a Home Assistant core object of its own on a temporary config folder
(the running instance is not touched), starts a fixture server on a free local
port in the same process, points a development catalogue at it and drives the
real manager: enable, in use, schedule, capabilities, the run parameter, an XML
error sent as success, an empty frame, conditional requests, on demand frames,
eviction, clearing. It contacts no provider. Exit status 0 when every check
passed.
"""
import asyncio
import io
import json
import os
import shutil
import sys
import tempfile
import time

from aiohttp import web
from PIL import Image

from homeassistant.core import HomeAssistant

from custom_components.lcards.weather_layers import async_setup_weather_layers, async_unload_weather_layers, cache, policy
from custom_components.lcards.weather_layers import manager as manager_module
from custom_components.lcards.weather_layers.manager import manager_of

CHECKS = []


def check(name, ok, detail=""):
    CHECKS.append((name, bool(ok), detail))
    print(("ok   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""), flush=True)


def png(colour=(200, 60, 60, 255), size=(64, 32)):
    out = io.BytesIO()
    Image.new("RGBA", size, colour).save(out, format="PNG")
    return out.getvalue()


class Source:
    """The fixture provider: a WMS and a newest-only picture, counting what it is asked."""

    def __init__(self):
        self.requests = []
        self.cloud_version = 1
        self.newest_run = None  # set by the test
        self.radar_times = []
        self.empty_times = set()
        self.fail = False

    def caps(self, layer):
        if layer == "radar":
            body = ",".join(policy.iso(t) for t in self.radar_times)
            return f'<Dimension name="time" units="ISO8601" default="x">{body}</Dimension>'
        run = self.newest_run
        times = ",".join(policy.iso(run + h * 3600) for h in range(0, 49))
        first = policy.iso(run - 3 * 43200)
        return (f'<Dimension name="time" units="ISO8601" default="x">{times}</Dimension>'
                f'<Dimension name="reference_time" units="ISO8601" default="{policy.iso(run)}">{first}/{policy.iso(run)}/PT12H</Dimension>')

    async def wms(self, request):
        q = {k.lower(): v for k, v in request.query.items()}
        self.requests.append(("wms", dict(request.query), dict(request.headers)))
        if self.fail:
            return web.Response(status=500, text="down")
        if q.get("request") == "GetCapabilities":
            return web.Response(text=self.caps(q.get("layer")), content_type="text/xml")
        when = policy.parse_time(q.get("time"))
        if q.get("layers") == "air":
            run = policy.parse_time(q.get("dim_reference_time"))
            if run is None or not (0 <= when - run <= 48 * 3600) or run > self.newest_run or run < self.newest_run - 3 * 43200:
                return web.Response(text='<ServiceExceptionReport><ServiceException code="NoMatch">no match</ServiceException></ServiceExceptionReport>', content_type="text/xml")
            # the run is painted into the picture, so a test can tell runs apart
            return web.Response(body=png((int(run // 43200) % 255, 10, 10, 255)), content_type="image/png")
        if when in self.empty_times:
            return web.Response(body=png((0, 0, 0, 0)), content_type="image/png")
        return web.Response(body=png(), content_type="image/png")

    async def clouds(self, request):
        self.requests.append(("clouds", dict(request.query), dict(request.headers)))
        etag = f'"v{self.cloud_version}"'
        headers = {"ETag": etag, "Cache-Control": "max-age=0"}
        if request.headers.get("If-None-Match") == etag:
            return web.Response(status=304, headers=headers)
        return web.Response(body=png((255, 255, 255, 120 + self.cloud_version)), content_type="image/png", headers=headers)

    async def legend(self, request):
        self.requests.append(("legend", dict(request.query), dict(request.headers)))
        return web.Response(body=png((10, 200, 10, 255), (120, 20)), content_type="image/png")

    def count(self, kind, **match):
        n = 0
        for k, query, _ in self.requests:
            q = {a.lower(): b for a, b in query.items()}
            if k == kind and all(q.get(a) == b for a, b in match.items()):
                n += 1
        return n


def dev_catalogue(base):
    wms = {"type": "wms", "url": f"{base}/wms", "projection": "equirectangular"}
    return {
        "sources": {"test_source": {"name": "Test source", "url": base, "credit": "Test credit", "credit_short": "Test", "requires_key": False}},
        "layers": {
            "test_clouds": {"name": "Test clouds", "kind": "overlay", "source": "test_source",
                            "fetch": {"type": "image", "url": f"{base}/clouds.png", "projection": "equirectangular"},
                            "time": {"mode": "latest", "basis": "fetched", "from": "fetched", "step": "PT3H"},
                            "refresh": 60, "history": "P1D", "size": [64, 32], "coverage": "global"},
            "test_rain": {"name": "Test rain", "kind": "overlay", "aliases": ["test_wet"], "source": "test_source",
                          "fetch": {**wms, "version": "1.1.1", "params": {"LAYERS": "rain", "TIME": "{time}"}},
                          "time": {"mode": "dated", "basis": "observed", "step": "PT30M", "lag": "PT1H", "settle": "PT3H", "past": "P1D", "max_gap": "PT1H"},
                          "refresh": 60, "history": "PT2H", "size": [64, 32], "coverage": "global"},
            "test_radar": {"name": "Test radar", "kind": "overlay", "source": "test_source",
                           "fetch": {**wms, "version": "1.3.0", "params": {"LAYERS": "radar", "TIME": "{time}"}},
                           "time": {"mode": "dated", "basis": "observed", "step": "PT6M", "discover": "capabilities", "lag": "PT6M", "past": "PT1H", "max_gap": "PT12M"},
                           "refresh": 60, "history": "PT1H", "size": [64, 32], "coverage": [-170, 17, -50, 67]},
            "test_air": {"name": "Test air", "kind": "field", "unit": "°C", "legend": {"image": f"{base}/legend.png"}, "source": "test_source",
                         "fetch": {**wms, "version": "1.3.0", "params": {"LAYERS": "air", "TIME": "{time}", "DIM_REFERENCE_TIME": "{run}"}},
                         "time": {"mode": "forecast", "basis": "valid", "step": "PT1H", "run_step": "PT12H", "discover": "capabilities", "future": "P2D", "max_gap": "PT3H"},
                         "refresh": 60, "history": "P1D", "size": [64, 32], "coverage": "global"},
        },
    }


async def settle(manager, seconds=5.0):
    """Wait until no check or fetch is running."""
    end = time.time() + seconds
    await asyncio.sleep(0.05)
    while time.time() < end and (manager._busy or manager._pending):  # noqa: SLF001
        await asyncio.sleep(0.05)
    await asyncio.sleep(0.05)


async def cycle(manager, layer=None):
    """Make every layer (or one) due and run one schedule tick."""
    for lid, state in manager._state.items():  # noqa: SLF001
        if layer is None or lid == layer:
            state["next"] = 0.0
    manager._tick()  # noqa: SLF001
    await settle(manager)


async def main():
    config = tempfile.mkdtemp(prefix="lcards-weather-smoke-")
    source = Source()
    app = web.Application()
    app.router.add_get("/wms", source.wms)
    app.router.add_get("/clouds.png", source.clouds)
    app.router.add_get("/legend.png", source.legend)
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "127.0.0.1", 0)
    await site.start()
    port = site._server.sockets[0].getsockname()[1]  # noqa: SLF001
    base = f"http://127.0.0.1:{port}"
    with open(os.path.join(config, "lcards_weather_dev.json"), "w", encoding="utf-8") as fh:
        json.dump(dev_catalogue(base), fh)

    hass = HomeAssistant(config)
    # A bare core has no network component, which Home Assistant's shared session needs: a plain one stands in.
    import aiohttp  # noqa: PLC0415
    session = aiohttp.ClientSession()
    manager_module.async_get_clientsession = lambda _hass: session
    events = []
    hass.bus.async_listen("lcards_event", lambda e: events.append(dict(e.data)))
    try:
        await async_setup_weather_layers(hass)
        manager = manager_of(hass)
        check("the manager starts", manager is not None)
        check("the development catalogue is added to the shipped one", {"clouds", "test_clouds", "test_air"} <= set(manager.catalogue["layers"]))
        check("the cache is under .cache/lcards/weather", manager.root == os.path.join(config, ".cache", "lcards", "weather"), manager.root)
        check("everything starts off", not any(s["enabled"] for s in manager.status()["layers"].values()))

        # Nothing is fetched for a layer that is not enabled, even when a display asks.
        release = manager.hold(["test_clouds", "test-rain", "test_wet", "nope"])
        await cycle(manager)
        check("a layer that is not enabled is never fetched", not source.requests, str(len(source.requests)))
        check("a frame of a disabled layer is refused", (await manager.async_frame("test_clouds", None))[0] == "disabled")

        error = await manager.async_set({"layers": {"test_clouds": {"enabled": True}, "test_rain": {"enabled": True}, "test_radar": {"enabled": True}, "test_air": {"enabled": True}}})
        check("an administrator enables layers", error is None, str(error))

        # In use: only the layers a subscription names are fetched.
        await cycle(manager)
        check("a layer in use is fetched", source.count("clouds") == 1 and source.count("wms", layers="rain") == 1)
        check("a layer nobody shows is not fetched", source.count("wms", layers="radar") == 0 and source.count("wms", layers="air") == 0)
        frames = manager.frames("test_rain")
        check("the frame list names the layer, the source and the frame", frames["layer"] == "test_rain" and frames["source"] == "test_source" and len(frames["frames"]) == 1 and frames["frames"][0]["basis"] == "observed")
        check("a stored frame fires weather_frame", any(e.get("action") == "weather_frame" and e.get("layer") == "test_rain" and e.get("time") for e in events))
        result = await manager.async_frame("test_rain", None)
        check("the newest frame is served as a picture", result[0] == "frame" and policy.picture_type(result[2][:16]) == "png")
        ua = source.requests[0][2].get("User-Agent", "")
        check("every request carries the LCARdS User-Agent", all(r[2].get("User-Agent", "").startswith("LCARdS/") for r in source.requests), ua)
        check("no request bypasses a cache", not any("no-cache" in json.dumps(r[2]).lower() or "Pragma" in r[2] for r in source.requests))

        # A layer in use keeps its schedule however often it is asked for or subscribed to again.
        asked = source.count("wms", layers="rain")
        for _ in range(5):
            manager.hold(["test_rain"])()
            await manager.async_frame("test_rain", None)
        manager._tick()  # noqa: SLF001
        await settle(manager)
        check("requests and new subscriptions do not hurry a layer that is in use", source.count("wms", layers="rain") == asked, f"{source.count('wms', layers='rain') - asked} extra")

        # One older frame a cycle, back to the history (2 hours of half-hourly frames: five in all).
        for _ in range(6):
            await cycle(manager, "test_rain")
        check("history is filled one frame a cycle and stops at its end", len(manager.frames("test_rain")["frames"]) == 5 and source.count("wms", layers="rain") == 5, f"{len(manager.frames('test_rain')['frames'])} frames, {source.count('wms', layers='rain')} requests")

        # A newest-only picture: conditional, and an unchanged reply stores nothing.
        await cycle(manager, "test_clouds")
        last = [r for r in source.requests if r[0] == "clouds"][-1]
        check("a newest-only picture is asked for conditionally", last[2].get("If-None-Match") == '"v1"')
        check("an unchanged picture stores nothing", len(manager.frames("test_clouds")["frames"]) == 1)
        source.cloud_version = 2
        await asyncio.sleep(0)  # the frame time is the minute: move the clock a minute on for a second frame
        index = manager._index("test_clouds", manager.feed("test_clouds"))  # noqa: SLF001
        index["frames"][0]["time"] -= 60
        await cycle(manager, "test_clouds")
        check("a changed picture is a new frame, kept beside the old one", len(manager.frames("test_clouds")["frames"]) == 2)
        check("a newest-only frame has basis fetched", manager.frames("test_clouds")["frames"][-1]["basis"] == "fetched")
        check("a newest-only source offers no range", manager.frames("test_clouds")["offered"]["from"] is None)

        # The endpoint: a request counts as use; a time the cache lacks is fetched on demand.
        release()
        now = time.time()
        step = 360.0
        newest = policy.floor_to(now - 200, step)
        source.radar_times = [newest - step * i for i in range(10, -1, -1)]
        first = await manager.async_frame("test_radar", None)
        check("a layer that has just come into use answers 503 while its first frame is fetched", first[0] == "fetching", str(first[0]))
        await settle(manager)
        got = await manager.async_frame("test_radar", None)
        check("then serves it", got[0] == "frame" and got[1]["time"] == newest)
        check("the capabilities are read per layer", source.count("wms", request="GetCapabilities", layer="radar") >= 1)
        check("a request through the endpoint keeps the layer in use", manager.status()["layers"]["test_radar"]["in_use"] is True)
        offered = manager.frames("test_radar")["offered"]
        check("the frame list says what the source offers", offered["from"] == policy.iso(source.radar_times[0]) and offered["to"] == policy.iso(newest), json.dumps(offered))
        older = source.radar_times[3]
        ask = await manager.async_frame("test_radar", older + 30)
        check("a time the source offers and the cache lacks answers 503 and starts a fetch", ask[0] == "fetching", str(ask[0]))
        await settle(manager)
        got = await manager.async_frame("test_radar", older + 30)
        check("and is then served, as the frame at or before that time", got[0] == "frame" and got[1]["time"] == older)
        none = await manager.async_frame("test_radar", source.radar_times[0] - 7200)
        check("a time outside what the source offers is 404 with the nearest", none[0] == "none" and none[1] is not None and none[1]["time"] == older, str(none[0]))

        # A forecast: the run is named in every request, and a new run replaces the frame.
        hour = policy.floor_to(now, 3600.0)
        source.newest_run = policy.floor_to(now - 3 * 3600, 43200.0)
        await manager.async_frame("test_air", None)
        await settle(manager)
        air = manager.frames("test_air")
        check("a forecast keeps the valid time now", len(air["frames"]) == 1 and air["frames"][0]["time"] == policy.iso(hour), json.dumps(air["frames"]))
        check("its frame carries the run", air["frames"][0]["run"] == policy.iso(source.newest_run) and air["frames"][0]["basis"] == "valid")
        maps = [q for k, q, _ in source.requests if k == "wms" and q.get("LAYERS") == "air" and q.get("REQUEST") == "GetMap"]
        check("every forecast request names its run in DIM_REFERENCE_TIME", maps and all(q.get("DIM_REFERENCE_TIME") for q in maps))
        ahead = hour + 24 * 3600
        ask = await manager.async_frame("test_air", ahead)
        await settle(manager)
        got = await manager.async_frame("test_air", ahead)
        check("a future frame is fetched when a display asks for it", ask[0] == "fetching" and got[0] == "frame" and got[1]["time"] == ahead)
        beyond = await manager.async_frame("test_air", hour + 20 * 86400)
        check("a time past the end of the forecast is not offered", beyond[0] == "none")
        # A timeline played ahead: a run of future frames, asked for without loading them. Every one
        # arrives, none is thrown away again, and the frame for now is still there afterwards.
        asked = [hour + h * 3600 for h in range(4, 24, 4)]
        near = await manager.async_request("test_air", hour + 2 * 3600)
        check("a time within max_gap of a cached frame needs no fetch", near == {"state": "cached", "time": policy.iso(hour)}, str(near))
        states = [(await manager.async_request("test_air", t))["state"] for t in asked]
        check("frames ahead are fetched when asked for, however many", all(s == "fetching" for s in states), str(states))
        await settle(manager, 20.0)
        have = {f["time"] for f in manager.frames("test_air")["frames"]}
        check("every frame asked for arrives and stays", all(policy.iso(t) in have for t in asked) and policy.iso(hour) in have and policy.iso(ahead) in have, f"{len(have)} frames")
        check("a frame that is there is reported as cached", (await manager.async_request("test_air", asked[3] + 600)) == {"state": "cached", "time": policy.iso(asked[3])})
        check("a time the source does not offer is none", (await manager.async_request("test_air", hour + 20 * 86400))["state"] == "none")
        check("a layer that is off is disabled", (await manager.async_request("clouds", None))["state"] == "disabled")

        # A field's legend picture: fetched from the source once, then served from the cache.
        legend = await manager.async_legend("test_air")
        again = await manager.async_legend("test_air")
        check("a field layer's legend is fetched once and kept", legend is not None and legend[1] == "png" and again == legend and source.count("legend") == 1, str(source.count("legend")))
        check("a layer without a legend has none", await manager.async_legend("test_rain") is None)

        # A newer run is published: the server now refuses the oldest run, and the current frame is replaced.
        old_run = source.newest_run
        source.newest_run = old_run + 43200
        manager._caps.clear()  # noqa: SLF001 - as if a refresh period had passed
        if hour - source.newest_run >= 0:
            await cycle(manager, "test_air")
            air = manager.frames("test_air")
            current = next(f for f in air["frames"] if f["time"] == policy.iso(hour))
            check("a newer run replaces the frame of the valid time now", current["run"] == policy.iso(source.newest_run), json.dumps(current))
        else:
            await cycle(manager, "test_air")
            current = next(f for f in manager.frames("test_air")["frames"] if f["time"] == policy.iso(hour))
            check("the previous run's frame stays until the new run covers the time", current["run"] == policy.iso(old_run), json.dumps(current))

        # An XML error sent as success, and a source that is down: a failure, backed off, one warning.
        source.fail = True
        release = manager.hold(["test_rain"])
        index = manager._index("test_rain", manager.feed("test_rain"))  # noqa: SLF001
        index["frames"].pop()  # so there is something to fetch
        await cycle(manager, "test_rain")
        status = manager.status()["layers"]["test_rain"]
        check("a failing source is reported in the status", status["error"] == "status 500", str(status["error"]))
        check("and retried after a minute, then two", 50 < manager._state["test_rain"]["next"] - time.time() <= 61)  # noqa: SLF001
        await cycle(manager, "test_rain")
        check("the back-off doubles", 110 < manager._state["test_rain"]["next"] - time.time() <= 121)  # noqa: SLF001
        source.fail = False
        await cycle(manager, "test_rain")
        check("a success clears the error", manager.status()["layers"]["test_rain"]["error"] is None)

        # An empty picture: not published yet inside settle, recorded as empty past it.
        rain = manager.feed("test_rain")
        index = manager._index("test_rain", rain)  # noqa: SLF001
        newest_rain = index["frames"][-1]["time"]
        index["frames"].pop()
        source.empty_times = {newest_rain}
        before = source.count("wms", layers="rain")
        await cycle(manager, "test_rain")
        check("a transparent frame for a recent time is not stored", not any(f["time"] == newest_rain for f in index["frames"]) and source.count("wms", layers="rain") == before + 1)

        # Settings: a key never comes back; the size cap evicts; a disabled layer loses its frames.
        check("the status never holds a key", "SECRET" not in json.dumps(manager.status()))
        folder = cache.feed_dir(manager.root, "test_rain", "test_source")
        check("frames are files named by their time", any(policy.parse_frame_file(n) for n in os.listdir(folder)), str(os.listdir(folder)))
        scaled = await manager.async_frame("test_rain", None, 256)
        check("a size above the native width serves the frame as it is", scaled[0] == "frame")
        await manager.async_clear("test_radar")
        check("clear deletes one layer's frames", not manager.frames("test_radar")["frames"] and manager.frames("test_rain")["frames"])
        error = await manager.async_set({"layers": {"test_rain": {"enabled": False}}})
        left = [n for n in os.listdir(folder) if policy.parse_frame_file(n)]
        check("a layer switched off loses its frames", error is None and not left, str(left))
        error = await manager.async_set({"layers": {"nope": {"enabled": True}}})
        check("a bad change is refused with the field named", isinstance(error, str) and "nope" in error, str(error))
        started = manager.refresh("test_clouds")
        await settle(manager)
        check("refresh fetches one layer now", started == ["test_clouds"])
        release()
        await async_unload_weather_layers(hass)
        check("the manager stops", manager_of(hass) is None)
    finally:
        await session.close()
        await runner.cleanup()
        await hass.async_stop(force=True)
        shutil.rmtree(config, ignore_errors=True)

    failed = [c for c in CHECKS if not c[1]]
    print(f"\n{len(CHECKS) - len(failed)} of {len(CHECKS)} checks passed")
    return 1 if failed else 0


sys.exit(asyncio.run(main()))
