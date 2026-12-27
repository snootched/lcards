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
import base64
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
        self.fail_tile = None   # (z, x, y): that tile answers 500, a real error
        self.no_tile = None     # (z, x, y): that tile is not there (404), as a tile with nothing in it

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

    async def tile(self, request):
        """Map tiles: the north half of the world red, the south blue."""
        z, x, y = (int(request.match_info[k]) for k in ("z", "x", "y"))
        self.requests.append(("tile", {"z": str(z), "x": str(x), "y": str(y), **request.query}, dict(request.headers)))
        if self.fail or self.fail_tile == (z, x, y):
            return web.Response(status=500, text="down")
        if self.no_tile == (z, x, y):
            return web.Response(status=404, text="no tile")
        north = (y + 0.5) / 2 ** z < 0.5
        return web.Response(body=png((255, 0, 0, 255) if north else (0, 0, 255, 255), (256, 256)), content_type="image/png")

    async def mercator(self, request):
        """A WMS in Web Mercator: the picture it is asked for, the north half green."""
        q = {k.lower(): v for k, v in request.query.items()}
        self.requests.append(("mercator", dict(request.query), dict(request.headers)))
        width, height = int(q.get("width", 64)), int(q.get("height", 64))
        img = Image.new("RGBA", (width, height), (0, 0, 255, 255))
        img.paste((0, 255, 0, 255), (0, 0, width, height // 2))
        out = io.BytesIO()
        img.save(out, format="PNG")
        return web.Response(body=out.getvalue(), content_type="image/png")

    async def away(self, request):
        """A redirect to somewhere a user layer may not go."""
        self.requests.append(("away", dict(request.query), dict(request.headers)))
        raise web.HTTPFound("ftp://127.0.0.1/secret")

    async def keyed(self, request):
        """A WMS that wants a key, and repeats the one it was given in its error text (as real ones do)."""
        self.requests.append(("keyed", dict(request.query), dict(request.headers)))
        given = request.query.get("k") or request.headers.get("X-Key")
        if given != "GOODKEY":
            return web.Response(text=f'<ServiceExceptionReport><ServiceException code="InvalidParameterValue">The key {given} is not valid for {request.url}</ServiceException></ServiceExceptionReport>', content_type="text/xml")
        return web.Response(body=png((1, 2, 3, 255)), content_type="image/png")

    async def alerts(self, request):
        """Area feeds: three alerts as the Canadian service writes them (one ended), or plain GeoJSON with ?plain=1."""
        self.requests.append(("alerts", dict(request.query), dict(request.headers)))
        if self.fail:
            return web.Response(status=500, text="down")
        now = time.time()
        def when(offset):
            return time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime(now + offset))
        # a square with 200 points along each side: thinning leaves its corners
        side = [i / 200 for i in range(200)]
        ring = [[-80 + t, 43] for t in side] + [[-79, 43 + t] for t in side] + [[-79 - t, 44] for t in side] + [[-80, 44 - t] for t in side] + [[-80, 43]]
        def alert(code, kind, colour, status, name):
            return {"type": "Feature", "id": f"{code}-1", "geometry": {"type": "Polygon", "coordinates": [ring]}, "properties": {
                "alert_code": code, "alert_type": kind, "alert_name_en": f"{name} {kind}", "alert_name_fr": f"{kind} de {name}", "alert_short_name_en": name.title(), "alert_short_name_fr": name.title(),
                "alert_text_en": "Take care.", "alert_text_fr": "Soyez prudents.", "risk_colour_en": colour, "feature_name_en": "Test County", "feature_name_fr": "Comte de test",
                "validity_datetime": when(-3600), "event_end_datetime": when(7200), "status_en": status, "feature_id": f"fea-{code}"}}
        if request.query.get("plain"):
            body = {"type": "FeatureCollection", "features": [
                {"type": "Feature", "id": "own-1", "geometry": {"type": "MultiPolygon", "coordinates": [[ring]]}, "properties": {"headline": "Flood Warning for Test County", "severity": "Severe", "description": "Water is rising.", "areaDesc": "Test County", "expires": when(3600)}},
                {"type": "Feature", "id": "own-2", "geometry": None, "properties": {"headline": "No shape"}},
            ]}
        else:
            body = {"type": "FeatureCollection", "features": [alert("WDW", "warning", "orange", "issued", "wind"), alert("SSV", "watch", "yellow", "continued", "snow squall"), alert("BZW", "warning", "yellow", "ended", "blizzard")]}
        return web.json_response(body)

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
        "areas": {"test_alerts": {"name": "Test alerts", "source": "test_source", "url": f"{base}/alerts", "params": {"f": "json"}, "reader": "eccc_alerts", "languages": ["en", "fr"], "refresh": 300, "coverage": [-81, 42, -78, 45]}},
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
            # (a picture a day that fills in through the day: renew)
            "test_fires": {"name": "Test fires", "kind": "overlay", "source": "test_source",
                           "fetch": {**wms, "version": "1.1.1", "params": {"LAYERS": "fires", "TIME": "{time}"}},
                           "time": {"mode": "dated", "basis": "observed", "step": "P1D", "lag": "PT0S", "renew": "PT0S", "past": "P3D", "max_gap": "P1D"},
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
    app.router.add_get("/tiles/{z}/{x}/{y}.png", source.tile)
    app.router.add_get("/mercator", source.mercator)
    app.router.add_get("/away/{z}/{x}/{y}.png", source.away)
    app.router.add_get("/alerts", source.alerts)
    app.router.add_get("/keyed", source.keyed)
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
        # (the event is delivered on a later turn of the loop: one turn was not always enough)
        await asyncio.sleep(0.05)
        check("open pages are told it started, once it answers", [e for e in events if e.get("action") == "weather_started"] == [{"action": "weather_started"}], str(events[:5]))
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

        # The frames ahead of now, fetched from the older run: the old one is served at once, the new one
        # fetched behind it, and a frame nobody asks for costs nothing.
        def run_of(when):
            return next(f["run"] for f in manager.frames("test_air")["frames"] if f["time"] == policy.iso(when))
        check("a frame ahead still has the older run", run_of(ahead) == policy.iso(old_run) and run_of(asked[2]) == policy.iso(old_run))
        maps_before = source.count("wms", layers="air", request="GetMap")
        got = await manager.async_frame("test_air", ahead)
        check("the older run's frame is served while the newer one is fetched", got[0] == "frame" and got[1]["run"] == old_run, str(got[0]))
        await settle(manager)
        got = await manager.async_frame("test_air", ahead)
        check("a newer run replaces a frame ahead of now when it is asked for", got[0] == "frame" and got[1]["run"] == source.newest_run, policy.iso(got[1]["run"]) if got[0] == "frame" else got[0])
        check("and it is announced with its run", any(e.get("action") == "weather_frame" and e.get("time") == policy.iso(ahead) and e.get("run") == policy.iso(source.newest_run) for e in events))
        state = await manager.async_request("test_air", asked[2])
        await settle(manager)
        check("asking without loading it replaces it too, and it reads as cached meanwhile", state == {"state": "cached", "time": policy.iso(asked[2])} and run_of(asked[2]) == policy.iso(source.newest_run), f"{state} {run_of(asked[2])}")
        await manager.async_frame("test_air", ahead)
        await manager.async_request("test_air", asked[2])
        await settle(manager)
        check("each was fetched once, and a frame nobody asked for was not", source.count("wms", layers="air", request="GetMap") - maps_before == 2 and run_of(asked[0]) == policy.iso(old_run), str(source.count("wms", layers="air", request="GetMap") - maps_before))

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

        # A day's picture fills in: a frame taken during its day is fetched again each refresh, in turns with the history.
        error = await manager.async_set({"layers": {"test_fires": {"enabled": True}}})
        release_fires = manager.hold(["test_fires"])
        # (this script has asked its one host for more in a minute than a host's budget allows)
        manager._budget.clear()  # noqa: SLF001
        asked_fires = lambda: source.count("wms", layers="fires")  # noqa: E731
        await cycle(manager, "test_fires")
        fires = manager._index("test_fires", manager.feed("test_fires"))  # noqa: SLF001
        today = policy.floor_to(time.time(), 86400.0)
        check("a daily layer with no lag fetches today's picture first", error is None and [f["time"] for f in fires["frames"]] == [today] and asked_fires() == 1, str([policy.iso(f["time"]) for f in fires["frames"]]))
        await cycle(manager, "test_fires")
        check("then yesterday's: a picture just taken is not renewed yet", sorted(f["time"] for f in fires["frames"]) == [today - 86400, today] and asked_fires() == 2, str(asked_fires()))
        await cycle(manager, "test_fires")
        check("with the history full and nothing due, nothing is asked", asked_fires() == 2, str(asked_fires()))
        taken = time.time() - 58
        next(f for f in fires["frames"] if f["time"] == today)["fetched"] = taken
        stored = sum(1 for e in events if e.get("action") == "weather_frame" and e.get("layer") == "test_fires")
        await cycle(manager, "test_fires")
        again = next(f for f in fires["frames"] if f["time"] == today)
        check("a refresh later today's picture is fetched again, and keeps its time", asked_fires() == 3 and again["fetched"] > taken + 30 and len(fires["frames"]) == 2, f"{asked_fires()} {again['fetched'] - taken}")
        check("the renewed picture is announced like any stored frame", sum(1 for e in events if e.get("action") == "weather_frame" and e.get("layer") == "test_fires") == stored + 1)
        next(f for f in fires["frames"] if f["time"] == today - 86400)["fetched"] = time.time() - 3600
        await cycle(manager, "test_fires")
        check("yesterday's picture, taken after its day ended, stands", asked_fires() == 3, str(asked_fires()))
        release_fires()
        await manager.async_set({"layers": {"test_fires": {"enabled": False}}})

        # Settings: a key never comes back; the size cap evicts; a disabled layer loses its frames.
        check("the status never holds a key", "SECRET" not in json.dumps(manager.status()))
        folder = cache.feed_dir(manager.root, "test_rain", "test_source")
        check("frames are files named by their time", any(policy.parse_frame_file(n) for n in os.listdir(folder)), str(os.listdir(folder)))
        scaled = await manager.async_frame("test_rain", None, 256)
        check("a size above the native width serves the frame as it is", scaled[0] == "frame")
        # A look only (?peek=1): the cached picture, with no fetch and no use counted.
        rain_index = manager._index("test_rain", manager.feed("test_rain"))  # noqa: SLF001
        used, asked_rain = rain_index.get("last_used"), source.count("wms", layers="rain")
        look = await manager.async_frame("test_rain", time.time() + 86400, 256, True)
        await settle(manager, 1.0)
        check("a look returns the picture the cache holds, whatever time is asked", look[0] == "frame" and len(look[2]) > 0 and look[3] == "test_source", str(look[0]))
        check("a look counts no use and fetches nothing", rain_index.get("last_used") == used and source.count("wms", layers="rain") == asked_rain)
        await manager.async_clear("test_radar")
        check("clear deletes one layer's frames", not manager.frames("test_radar")["frames"] and manager.frames("test_rain")["frames"])
        asked_radar = source.count("wms", layers="radar")
        look = await manager.async_frame("test_radar", None, None, True)
        await settle(manager, 1.0)
        check("a look at a layer with no pictures finds none, and starts no fetch", look[0] == "none" and source.count("wms", layers="radar") == asked_radar, str(look[0]))
        error = await manager.async_set({"layers": {"test_rain": {"enabled": False}}})
        left = [n for n in os.listdir(folder) if policy.parse_frame_file(n)]
        check("a layer switched off loses its frames", error is None and not left, str(left))
        error = await manager.async_set({"layers": {"nope": {"enabled": True}}})
        check("a bad change is refused with the field named", isinstance(error, str) and "nope" in error, str(error))
        started = manager.refresh("test_clouds")
        await settle(manager)
        check("refresh fetches one layer now", started == ["test_clouds"])
        # ── User layers ──────────────────────────────────────────────────────
        async def go(layer):
            # (this script has asked its one host for more in a minute than a host's budget allows)
            manager._budget.clear()  # noqa: SLF001
            await cycle(manager, layer)

        def pixels(data):
            return Image.open(io.BytesIO(data)).convert("RGBA")

        own_source = {"name": "Own", "url": "https://example.org/terms", "credit": "Own credit", "requires_key": False}

        def own(fetch, **more):
            layer = {"name": "Own tiles", "kind": "overlay", "fetch": fetch, "time": {"mode": "latest", "basis": "fetched", "from": "fetched", "step": "PT10M"},
                     "refresh": 300, "history": "PT1H", "size": [64, 32], "coverage": "global", **more}
            return {"layer": layer, "source": own_source, "confirm_rights": True}

        tiles = {"type": "xyz", "url": f"{base}/tiles/{{z}}/{{x}}/{{y}}.png", "projection": "web_mercator", "zoom": 1}
        error = await manager.async_set({"user_layers": {"user_tiles": own(tiles)}})
        check("a user layer is refused while user layers are off", isinstance(error, str) and "Allow user layers" in error, str(error))
        await manager.async_set({"allow_user_layers": True})
        error = await manager.async_set({"user_layers": {"user_tiles": own(tiles)}})
        check("a local address is refused without Allow local sources", isinstance(error, str) and "https" in error, str(error))
        await manager.async_set({"allow_local_sources": True})
        asked = len(source.requests)
        error = await manager.async_set({"user_layers": {"user_tiles": own(tiles)}})
        check("an administrator adds a layer of their own", error is None and manager.settings["layers"].get("user_tiles") == {"enabled": True}, str(error))
        check("it is in the catalogue, marked as the user's", manager.catalogue["layers"]["user_tiles"].get("user") is True and manager.feed("user_tiles").get("user") is True)
        check("the built-in catalogue is not changed", "user_tiles" not in manager.base["layers"])
        check("adding it fetches nothing", len(source.requests) == asked)
        release_own = manager.hold(["user_tiles"])
        await go("user_tiles")
        got = await manager.async_frame("user_tiles", None)
        check("a frame of tiles is fetched as its four tiles", got[0] == "frame" and source.count("tile") == 4, f"{got[0]} {source.count('tile')} {manager.status()['layers']['user_tiles']['error']}")
        if got[0] == "frame":
            img = pixels(got[2])
            check("the tiles are one equirectangular picture of the layer's size", img.size == (64, 32) and got[1]["ext"] == "png", str(img.size))
            check("north of the equator is the north tiles, south the south", img.getpixel((20, 14)) == (255, 0, 0, 255) and img.getpixel((20, 17)) == (0, 0, 255, 255), f"{img.getpixel((20, 14))} {img.getpixel((20, 17))}")
            check("beyond where Mercator ends the picture is clear", img.getpixel((20, 0))[3] == 0 and img.getpixel((20, 31))[3] == 0)
        tile_ua = [r[2].get("User-Agent", "") for r in source.requests if r[0] == "tile"]
        check("tiles are asked for as LCARdS", all(ua.startswith("LCARdS/") for ua in tile_ua))
        host = policy.host_of(base)
        check("the user layers' own budget counts the frame and its tiles", len(manager._user_budget[host]["frames"]) == 1 and len(manager._user_budget[host]["requests"]) == 4)  # noqa: SLF001

        # A tile that fails (a real error) leaves no picture with a hole in it; a tile that is not there does.
        stored = manager.frames("user_tiles")["frames"]
        source.fail_tile = (1, 1, 0)
        manager._index("user_tiles", manager.feed("user_tiles"))["expires"] = None  # noqa: SLF001
        await go("user_tiles")
        status = manager.status()["layers"]["user_tiles"]
        check("a picture one of whose tiles failed is not stored, and the layer says why", manager.frames("user_tiles")["frames"] == stored and "1 of 4 tiles failed" in str(status["error"]), str(status["error"]))
        check("and is asked for again soon, not at its next refresh", 0 < manager._st("user_tiles")["next"] - time.time() <= policy.RETRY_FIRST + 1)  # noqa: SLF001
        # a card is told that the layer fails (not why): its frame list says so, and pages hear of it once
        told = [e for e in events if e.get("action") == "weather_status" and e.get("layer") == "user_tiles"]
        check("pages are told when a layer starts to fail, and its frame list says it fails", manager.frames("user_tiles").get("failing") is True and len(told) == 1 and "error" not in manager.frames("user_tiles"), json.dumps(told))
        await go("user_tiles")
        check("the same failure again is not news", len([e for e in events if e.get("action") == "weather_status" and e.get("layer") == "user_tiles"]) == 1)
        source.fail_tile, source.no_tile = None, (1, 1, 0)
        await go("user_tiles")
        check("and when it works again", "failing" not in manager.frames("user_tiles") and len([e for e in events if e.get("action") == "weather_status" and e.get("layer") == "user_tiles"]) == 2)
        got = await manager.async_frame("user_tiles", None)
        status = manager.status()["layers"]["user_tiles"]
        check("the next try stores it; a tile that is simply not there is left clear", status["error"] is None and got[0] == "frame" and pixels(got[2]).getpixel((40, 14))[3] == 0 and pixels(got[2]).getpixel((20, 14)) == (255, 0, 0, 255), f"{status['error']} {got[0]}")
        source.no_tile = None

        # A layer of a box: the frame says what it covers.
        box = [-10.0, 30.0, 10.0, 60.0]
        error = await manager.async_set({"user_layers": {"user_box": own({**tiles, "zoom": 3}, name="Own box", coverage=box, extent="coverage", size=[32, 48])}})
        manager.hold(["user_box"])
        await go("user_box")
        got = await manager.async_frame("user_box", None)
        check("a layer of a box is a picture of its box", error is None and got[0] == "frame" and got[1].get("extent") == box and pixels(got[2]).size == (32, 48), f"{error} {got[0]}")
        check("and every pixel of it is in the box", got[0] == "frame" and pixels(got[2]).getpixel((1, 1)) == (255, 0, 0, 255) and pixels(got[2]).getpixel((30, 46)) == (255, 0, 0, 255))

        # A Web Mercator WMS is asked in EPSG:3857 and re-projected.
        merc = {"type": "wms", "version": "1.3.0", "url": f"{base}/mercator", "params": {"LAYERS": "m"}, "projection": "web_mercator"}
        error = await manager.async_set({"user_layers": {"user_merc": own(merc, name="Own mercator")}})
        manager.hold(["user_merc"])
        await go("user_merc")
        got = await manager.async_frame("user_merc", None)
        asked_merc = [r[1] for r in source.requests if r[0] == "mercator"]
        check("a Web Mercator WMS is asked for the Mercator square", error is None and asked_merc and asked_merc[-1].get("CRS") == "EPSG:3857" and asked_merc[-1].get("WIDTH") == asked_merc[-1].get("HEIGHT"), f"{error} {asked_merc[-1:]}")
        if got[0] == "frame":
            img = pixels(got[2])
            check("its picture is moved to latitude and longitude", img.size == (64, 32) and img.getpixel((10, 12)) == (0, 255, 0, 255) and img.getpixel((10, 20)) == (0, 0, 255, 255) and img.getpixel((10, 0))[3] == 0, f"{img.size} {img.getpixel((10, 12))}")
        else:
            check("its picture is moved to latitude and longitude", False, f"{got[0]} {manager.status()['layers']['user_merc']['error']}")

        # A redirect to an address a user layer may not reach is refused, whatever the switch says.
        error = await manager.async_set({"user_layers": {"user_away": own({**tiles, "url": f"{base}/away/{{z}}/{{x}}/{{y}}.png"}, name="Own away")}})
        manager.hold(["user_away"])
        await go("user_away")
        status = manager.status()["layers"]["user_away"]
        check("a redirect to a refused address fails the layer", error is None and "refused" in str(status["error"]) and not manager.frames("user_away")["frames"], str(status["error"]))

        # In place of a built-in layer.
        error = await manager.async_set({"user_layers": {"user_swap": own(tiles, name="Own swap", replaces="test_clouds")}})
        check("a source added for a built-in layer is one of its sources, and is not used by itself", error is None and manager.feed("test_clouds")["source"] != "user_swap" and "user_swap" in [f["source"] for f in manager.catalogue["layers"]["test_clouds"]["sources"]] and "user_swap" not in manager.catalogue["layers"], str(error))
        error = await manager.async_set({"layers": {"test_clouds": {"source": "user_swap"}}})
        check("chosen, it is the source in use of that layer", error is None and manager.feed("test_clouds")["source"] == "user_swap", str(error))
        await go("test_clouds")
        got = await manager.async_frame("test_clouds", None)
        check("that layer is then served from the user's source", got[0] == "frame" and got[3] == "user_swap", str(got[0]))

        # A test of a layer as written: one picture fetched, nothing stored, nothing added.
        manager._budget.clear()  # noqa: SLF001
        before = (json.dumps(manager.settings["user"], sort_keys=True), sorted(manager.indexes))
        tried = await manager.async_try("user_trial_run", own(tiles, name="Trial"))
        seen = pixels(base64.b64decode(tried["picture"].split(",", 1)[1])) if tried.get("ok") else None
        check("a test returns the picture it would store", tried.get("ok") is True and seen is not None and seen.size == (64, 32) and tried["requests"] == 4 and (tried["width"], tried["height"]) == (64, 32), json.dumps({k: v for k, v in tried.items() if k != "picture"}))
        check("a test stores and adds nothing", before == (json.dumps(manager.settings["user"], sort_keys=True), sorted(manager.indexes)) and "user_trial_run" not in manager.catalogue["layers"] and manager._trial is None)  # noqa: SLF001
        tried = await manager.async_try("user_trial_run", own({**tiles, "url": f"{base}/away/{{z}}/{{x}}/{{y}}.png"}, name="Trial"))
        check("a test reports what went wrong", tried.get("ok") is False and "refused" in str(tried.get("error")), json.dumps(tried))
        tried = await manager.async_try("user_trial_run", own({**tiles, "url": "ftp://example.org/{z}/{x}/{y}.png"}, name="Trial"))
        check("a test checks the layer first", tried.get("ok") is False and "fetch.url" in str(tried.get("error")) and "requests" not in tried, json.dumps(tried))

        # What a signed-in user who is no administrator can read of a user layer: no address, and no error that names one.
        seen = json.dumps([policy.public_catalogue(manager.catalogue, manager.settings), manager.status(False), manager.frames("user_tiles"), manager.frames("test_clouds"), manager.area_list(False)])
        check("no address of a user layer is in what every signed-in user reads", f"127.0.0.1:{port}/tiles" not in seen and "/away/" not in seen and "/mercator" not in seen and '"fetch"' in seen, seen[:300])
        check("nor the reason one failed, which an administrator still reads", manager.status(False)["layers"]["user_away"]["error"] == manager_module.HIDDEN_ERROR and "refused" in manager.status(True)["layers"]["user_away"]["error"])
        check("a built-in layer's error is for everyone", manager.status(False)["layers"]["test_rain"]["error"] == manager.status(True)["layers"]["test_rain"]["error"])
        error = await manager.async_set({"user_layers": {"user_leak": own({**tiles, "url": f"{base}/tiles/{{z}}/{{x}}/{{y}}.png?appid=SECRET"}, name="Leak")}})
        check("an address that holds a key is refused", isinstance(error, str) and "holds a key" in error and "user_leak" not in manager.settings["user"]["layers"], str(error))

        # A source with a key: the key typed for a test is sent and kept nowhere; a stored key goes only to its own host.
        keyed_source = {**own_source, "requires_key": True, "auth": {"in": "query", "name": "k"}}
        def keyed(url=None, **auth):
            layer = {"name": "Keyed", "kind": "overlay", "fetch": {"type": "wms", "version": "1.3.0", "url": url or f"{base}/keyed", "params": {"LAYERS": "x"}, "projection": "equirectangular"},
                     "time": {"mode": "latest", "basis": "fetched", "from": "fetched", "step": "PT10M"}, "refresh": 300, "history": "PT1H", "size": [64, 32], "coverage": "global"}
            return {"layer": layer, "source": {**keyed_source, **({"auth": auth} if auth else {})}, "confirm_rights": True}
        def sent(n=1):
            return [(r[1].get("k"), r[2].get("X-Key")) for r in source.requests if r[0] == "keyed"][-n:]
        stored_before = dict(manager.settings["keys"])
        manager._budget.clear()  # noqa: SLF001
        asked = source.count("keyed")
        tried = await manager.async_try("user_keyed", keyed())
        check("a new layer that needs a key is not tested without one, and nothing is sent", tried.get("ok") is False and "enter the key" in str(tried.get("error")) and source.count("keyed") == asked, json.dumps(tried))
        tried = await manager.async_try("user_keyed", keyed(), "GOODKEY")
        check("a key typed for the test is sent with it", tried.get("ok") is True and sent() == [("GOODKEY", None)], json.dumps({k: v for k, v in tried.items() if k != "picture"}))
        tried = await manager.async_try("user_keyed", keyed(**{"in": "header", "name": "X-Key"}), "GOODKEY")
        check("as a header where the layer says so", tried.get("ok") is True and sent() == [(None, "GOODKEY")], str(sent()))
        check("and is stored nowhere", manager.settings["keys"] == stored_before and "GOODKEY" not in json.dumps(manager.settings) and manager._trial is None and "GOODKEY" not in manager._keys())  # noqa: SLF001
        tried = await manager.async_try("user_keyed", keyed(), "WRONG-KEY+1")
        check("a typed key is taken out of the error the source sends back", tried.get("ok") is False and "WRONG-KEY" not in str(tried.get("error")) and "WRONG-KEY%2B1" not in str(tried.get("error")) and "***" in str(tried.get("error")), json.dumps(tried))
        error = await manager.async_set({"user_layers": {"user_keyed": keyed()}, "keys": {"user_keyed": "STOREDKEY"}})
        check("a layer and its key are saved in one change", error is None and manager.settings["keys"].get("user_keyed") == "STOREDKEY", str(error))
        manager._budget.clear()  # noqa: SLF001
        tried = await manager.async_try("user_keyed", keyed())
        check("a test of a saved layer sends its stored key to the same host", sent() == [("STOREDKEY", None)], str(sent()))
        asked = source.count("keyed")
        tried = await manager.async_try("user_keyed", keyed(f"http://localhost:{port}/keyed"))
        check("and never to another host: the test asks for a key, and sends nothing", tried.get("ok") is False and "enter the key" in str(tried.get("error")) and source.count("keyed") == asked, json.dumps(tried))
        manager.hold(["user_keyed"])
        await go("user_keyed")
        status = manager.status()["layers"]["user_keyed"]
        check("a stored key is taken out of an error the source sends back", sent() == [("STOREDKEY", None)] and status["error"] and "STOREDKEY" not in status["error"] and "***" in status["error"], str(status["error"]))
        check("a key is in nothing a browser reads", "STOREDKEY" not in json.dumps([policy.public_catalogue(manager.catalogue, manager.settings), manager.status(), policy.masked_settings(manager.settings)]))
        await manager.async_set({"user_layers": {"user_keyed": None}})

        # Switching user layers off and on again loses nothing.
        await manager.async_set({"keys": {"user_tiles": "TILEKEY"}, "layers": {"user_tiles": {"history": "PT3H"}}})
        await manager.async_set({"allow_user_layers": False})
        check("off, a user layer's state and key wait", manager.settings["layers"].get("user_tiles") == {"enabled": True, "history": "PT3H"} and manager.settings["keys"].get("user_tiles") == "TILEKEY" and "user_tiles" not in manager.catalogue["layers"], json.dumps(manager.settings["layers"].get("user_tiles")))
        again = policy.read_settings(json.loads(json.dumps(manager.settings)), manager.base)
        check("and a restart while off keeps them", again["layers"].get("user_tiles") == {"enabled": True, "history": "PT3H"} and again["keys"].get("user_tiles") == "TILEKEY")
        await manager.async_set({"allow_user_layers": True})
        check("on again, the layer is as it was: enabled, with its own source back in place of the built-in one", manager._usable("user_tiles") and manager.feed("test_clouds")["source"] == "user_swap")  # noqa: SLF001
        await manager.async_set({"keys": {"user_tiles": None}, "layers": {"user_tiles": {"history": None}}})

        # A day of failures pauses a user layer; resuming tries again.
        source.fail = True
        manager._st("user_tiles")["failing_since"] = time.time() - policy.PAUSE_AFTER - 10  # noqa: SLF001
        await go("user_tiles")
        status = manager.status()["layers"]["user_tiles"]
        check("a user layer that failed for a day is paused", "user_tiles" in manager.settings["paused"] and status.get("paused") is True and status["available"] is False, json.dumps(status))
        check("a paused layer is not asked for again", (await manager.async_frame("user_tiles", None))[0] == "disabled")
        manager._st("test_clouds")["failing_since"] = time.time() - policy.PAUSE_AFTER - 10  # noqa: SLF001
        await go("test_clouds")
        check("a paused replacement steps aside for the built-in source", "user_swap" in manager.settings["paused"] and manager.feed("test_clouds")["source"] == "test_source")
        source.fail = False
        error = await manager.async_set({"resume": ["user_tiles", "user_swap"]})
        check("resume takes the pause off", error is None and not manager.settings["paused"] and manager.status()["layers"]["user_tiles"]["available"] is True, str(error))

        # Removing a layer takes its pictures; switching user layers off takes them out of the catalogue.
        folder = cache.feed_dir(manager.root, "user_box", "user_box")
        had = [n for n in os.listdir(folder) if policy.parse_frame_file(n)]
        error = await manager.async_set({"user_layers": {"user_box": None, "user_away": None}})
        left = [n for n in os.listdir(folder) if policy.parse_frame_file(n)] if os.path.isdir(folder) else []
        check("removing a user layer deletes its pictures, and its folder with them", error is None and had and not left and not os.path.exists(folder) and "user_box" not in manager.catalogue["layers"], f"{error} {had} {left}")
        error = await manager.async_set({"allow_local_sources": False})
        check("local sources cannot be switched off under a layer that needs them", isinstance(error, str) and "fetch.url" in error, str(error))
        await manager.async_set({"allow_user_layers": False})
        check("switched off, user layers leave the catalogue and their layer its own source", "user_tiles" not in manager.catalogue["layers"] and manager.feed("test_clouds")["source"] == "test_source")
        check("and their settings are kept for when they are allowed again", "user_tiles" in manager.settings["user"]["layers"])
        # The guard itself, with the switch off: the address is refused before anything is sent.
        manager.settings["allow_local_sources"] = False
        try:
            await manager._send({"user": True, "source": "user_tiles"}, {"url": f"{base}/clouds.png", "params": {}, "headers": {}})  # noqa: SLF001
            check("the guarded session refuses a local address", False, "it answered")
        except Exception as err:  # noqa: BLE001
            check("the guarded session refuses a local address", type(err).__name__ == "FetchError" and "https" in str(err), f"{type(err).__name__}: {err}")
        release_own()

        # ── Area feeds ───────────────────────────────────────────────────────
        # (the user layers above are done with: a clean slate, with both switches off)
        manager.settings["allow_local_sources"] = True
        await manager.async_set({"user_layers": {lid: None for lid in list(manager.settings["user"]["layers"])}})
        await manager.async_set({"allow_local_sources": False})
        async def look():
            manager._budget.clear()  # noqa: SLF001
            manager._tick()  # noqa: SLF001
            await settle(manager)

        check("an area feed starts off, and is refused", manager.area_answer("test_alerts", "en")[0] == "disabled" and manager.area_answer("nope", "en")[0] == "unknown" and manager.area_list()["test_alerts"]["enabled"] is False)
        release_areas = manager.hold(["test_alerts"])
        await look()
        check("a feed that is off is not asked for, even while held", source.count("alerts") == 0)
        error = await manager.async_set({"areas": {"test_alerts": {"enabled": True}}})
        await look()
        state, got, tag = manager.area_answer("test_alerts", "en")
        check("an enabled feed in use is fetched once, with its parameters and the integration's User-Agent", error is None and source.count("alerts", f="json") == 1 and [r[2].get("User-Agent", "") for r in source.requests if r[0] == "alerts"][0].startswith("LCARdS/"), str(error))
        ids = sorted(a["id"] for a in got["areas"]) if got else []
        check("its areas are read into the common shape; an ended one is left out", state == "ok" and ids == ["fea-SSV.SSV", "fea-WDW.WDW"], str(ids))
        first = got["areas"][0]
        check("the most severe comes first, with its kind, severity and times", first["id"] == "fea-WDW.WDW" and first["kind"] == "warning" and first["severity"] == 2 and first["title"] == "wind warning" and first["area"] == "Test County" and first["until"].endswith("Z"), json.dumps({k: v for k, v in first.items() if k != "shape"}))
        check("a shape is thinned: 801 points of a square become its corners", len(first["shape"]) == 1 and len(first["shape"][0][0]) <= 6, str(len(first["shape"][0][0])))
        check("a text is sent once and an area holds its place", got["texts"] == ["Take care."] and first["text"] == 0, json.dumps(got["texts"]))
        french = manager.area_answer("test_alerts", "fr-CA")[1]
        check("the page's language chooses the text", french["language"] == "fr" and french["texts"] == ["Soyez prudents."] and french["areas"][0]["title"] == "warning de wind")
        check("the same areas give the same tag, another language another", manager.area_answer("test_alerts", "en")[2] == tag and manager.area_answer("test_alerts", "fr")[2] != tag)
        await manager.async_set({"areas": {"test_alerts": {"language": "fr"}}})
        check("the feed's own language setting wins over the page's", manager.area_answer("test_alerts", "en")[1]["language"] == "fr")
        await manager.async_set({"areas": {"test_alerts": {"language": "auto"}}})
        await look()
        check("it is not asked for again before its refresh", source.count("alerts") == 1)
        kept = os.path.join(manager.root, "areas", "test_alerts.json")
        check("the areas are kept for the next start", os.path.exists(kept))
        source.fail = True
        manager._ast("test_alerts")["next"] = 0.0  # noqa: SLF001
        await look()
        failed = manager.area_answer("test_alerts", "en")[1]
        def told():
            return sum(1 for e in events if e == {"action": "weather_areas", "feed": "test_alerts"})
        check("a page is told of a failure, and that is another answer", told() == 2 and manager.area_answer("test_alerts", "en")[2] != tag, str(told()))
        manager._ast("test_alerts")["next"] = 0.0  # noqa: SLF001
        await look()
        check("the same failure again is not news", told() == 2, str(told()))
        check("a failed fetch keeps the last areas and says why", len(failed["areas"]) == 2 and "500" in str(failed.get("error")) and manager.area_list()["test_alerts"]["error"], json.dumps(failed.get("error")))
        source.fail = False
        before = manager._ast("test_alerts")["fetched"]  # noqa: SLF001
        manager._ast("test_alerts")["next"] = 0.0  # noqa: SLF001
        await asyncio.sleep(0.01)
        await look()
        good = manager.area_answer("test_alerts", "en")
        check("the same areas received again: pages are told and the time moves", told() == 3 and manager._ast("test_alerts")["fetched"] > before and "error" not in good[1], str(told()))  # noqa: SLF001
        check("the answer has what a source tag needs: the name, the credit without the key's place, the refresh", good[1]["name"] == "Test alerts" and good[1]["credit"].get("credit_short") and "auth" not in good[1]["credit"] and good[1]["refresh"] == 300, json.dumps(good[1]["credit"]))
        listed_now = manager.area_list()["test_alerts"]
        check("the feed list says a held feed is in use, on how many displays, and when it is checked next", listed_now["in_use"] is True and listed_now["displays"] == 1 and str(listed_now["next_fetch"]).endswith("Z"), json.dumps({k: listed_now.get(k) for k in ("in_use", "displays", "next_fetch")}))
        # A look only (?peek=1): the areas held, and the feed does not come into use.
        held_subs = manager._area_subs.pop("test_alerts")  # noqa: SLF001
        held_used = manager._area_used.pop("test_alerts", None)  # noqa: SLF001
        held_next = manager._ast("test_alerts")["next"]  # noqa: SLF001
        manager._ast("test_alerts")["next"] = time.time() + 500  # noqa: SLF001
        peeked = manager.area_answer("test_alerts", "en", True, True)
        idle = manager.area_list()["test_alerts"]
        check("a look at a feed gives the areas held and does not bring it into use",
              peeked[0] == "ok" and len(peeked[1]["areas"]) == len(good[1]["areas"]) and "test_alerts" not in manager._area_used  # noqa: SLF001
              and manager._ast("test_alerts")["next"] > time.time() + 400 and idle["in_use"] is False and idle["displays"] == 0 and idle["next_fetch"] is None,  # noqa: SLF001
              json.dumps({k: idle.get(k) for k in ("in_use", "displays", "next_fetch")}))
        manager._area_subs["test_alerts"] = held_subs  # noqa: SLF001
        if held_used is not None:
            manager._area_used["test_alerts"] = held_used  # noqa: SLF001
        manager._ast("test_alerts")["next"] = held_next  # noqa: SLF001
        # how often it is checked is a setting: a shorter one brings the next check forward
        state = manager._ast("test_alerts")  # noqa: SLF001
        error = await manager.async_set({"areas": {"test_alerts": {"refresh": 1800}}})
        state["next"] = 0.0
        await look()
        wait = state["next"] - time.time()
        shown = manager.area_answer("test_alerts", "en")[1]["refresh"]
        check("a feed set to 30 minutes is checked 30 minutes later, and pages are told so", error is None and 1700 < wait <= 1980 and shown == 1800 and manager.area_list()["test_alerts"]["refresh"] == 1800, f"{error} {wait:.0f} {shown}")
        await manager.async_set({"areas": {"test_alerts": {"refresh": 300}}})
        wait = state["next"] - time.time()
        check("set back to 5 minutes, the next check is at most 5 minutes away", 0 < wait <= 300, f"{wait:.0f}")
        error = await manager.async_set({"areas": {"test_alerts": {"refresh": 60}}})
        check("another length is refused", isinstance(error, str) and "refresh" in error, str(error))
        # the host's requests for the day are spent: alerts still go, pictures wait
        spent = [time.time() - 100.0] * policy.BUDGET_PER_DAY
        host = policy.host_of(base)
        manager._budget[host] = list(spent)  # noqa: SLF001
        manager._ast("test_alerts")["next"] = 0.0  # noqa: SLF001
        asked = source.count("alerts")
        manager._tick()  # noqa: SLF001
        await settle(manager)
        check("with the day's requests spent an alert check still goes, and counts", source.count("alerts") == asked + 1 and len(manager._budget[host]) == policy.BUDGET_PER_DAY + 1, str(source.count("alerts") - asked))  # noqa: SLF001
        check("and a picture waits", manager._spend(f"{base}/wms", time.time()) is False)  # noqa: SLF001
        manager._alert_checks[host] = [time.time()] * policy.ALERTS_PER_DAY  # noqa: SLF001
        manager._ast("test_alerts")["next"] = 0.0  # noqa: SLF001
        await look()
        check("alert checks have a ceiling too, which is no failure of the feed", source.count("alerts") == asked + 1 and manager.area_list()["test_alerts"]["error"] is None)
        manager._alert_checks.clear()  # noqa: SLF001
        # a feed of the user's own: plain GeoJSON, through the guarded session
        own_feed = {"name": "Own alerts", "url": f"{base}/alerts?plain=1", "credit": "Own credit", "credit_url": "https://example.org/terms", "confirm_rights": True}
        await manager.async_set({"allow_user_layers": False})
        error = await manager.async_set({"user_areas": {"user_own_alerts": own_feed}})
        check("a feed of your own is refused while user layers are off", isinstance(error, str) and "Allow user layers" in error, str(error))
        await manager.async_set({"allow_user_layers": True})
        error = await manager.async_set({"user_areas": {"user_own_alerts": own_feed}})
        check("and a local address without Allow local sources", isinstance(error, str) and "url" in error, str(error))
        await manager.async_set({"allow_local_sources": True})
        error = await manager.async_set({"user_areas": {"user_own_alerts": own_feed}})
        release_own_areas = manager.hold(["user_own_alerts"])
        await look()
        own_state, own_got, _ = manager.area_answer("user_own_alerts", "en")
        one = own_got["areas"][0] if own_got and own_got["areas"] else {}
        check("a feed of your own is read as GeoJSON: title, severity, kind from its words; a feature with no shape is left out", error is None and own_state == "ok" and len(own_got["areas"]) == 1 and one.get("title") == "Flood Warning for Test County" and one.get("severity") == 2 and one.get("kind") == "warning" and one.get("area") == "Test County", f"{error} {json.dumps({k: v for k, v in one.items() if k != 'shape'})}")
        listed = manager.area_list()
        check("it is listed with its own credit", listed["user_own_alerts"]["user"] is True and listed["user_own_alerts"]["credit"]["credit"] == "Own credit" and listed["user_own_alerts"]["enabled"] is True)
        source.fail = True
        manager._ast("user_own_alerts")["next"] = 0.0  # noqa: SLF001
        await look()
        source.fail = False
        check("why a feed of your own failed is for an administrator only", "500" in str(manager.area_list()["user_own_alerts"]["error"]) and manager.area_list(False)["user_own_alerts"]["error"] == manager_module.HIDDEN_ERROR
              and manager.area_answer("user_own_alerts", "en", False)[1]["error"] == manager_module.HIDDEN_ERROR and "plain=1" not in json.dumps([manager.area_list(False), manager.area_answer("user_own_alerts", "en", False)[1]]))
        error = await manager.async_set({"user_areas": {"user_own_alerts": {**own_feed, "url": f"{base}/alerts?plain=1&token=abc"}}})
        check("a feed address that holds a key is refused", isinstance(error, str) and "holds a key" in error, str(error))
        error = await manager.async_set({"user_areas": {"user_own_alerts": None}})
        check("removing it takes it out of the list and its file with it", error is None and "user_own_alerts" not in manager.area_list() and not os.path.exists(os.path.join(manager.root, "areas", "user_own_alerts.json")), str(error))
        await manager.async_set({"areas": {"test_alerts": {"enabled": False}}})
        check("a feed switched off keeps nothing", manager.area_answer("test_alerts", "en")[0] == "disabled" and not os.path.exists(kept))
        release_own_areas()
        release_areas()

        # ── Counters ─────────────────────────────────────────────────────────
        from custom_components.lcards.weather_layers import stats as stats_module  # noqa: PLC0415
        seen = await manager.async_stats()
        host = policy.host_of(base)
        # (the source last asked there; one that is gone since leaves its id, and the page then shows the address)
        check("the counters say whose a host is, for hosts they count", bool(seen["host_sources"].get(host)) and all(isinstance(v, str) and h in seen["hosts"] for h, v in seen["host_sources"].items()), json.dumps(seen.get("host_sources")))
        asked = {kind: sum(1 for r in source.requests if r[0] == kind) for kind in ("wms", "clouds", "legend", "tile", "mercator", "away", "alerts", "keyed")}
        counted = seen["hosts"][host]["last_day"]
        check("every request sent is counted against its host", counted[0] == sum(asked.values()), f"{counted} {asked}")
        check("and the alert checks among them", counted[1] == asked["alerts"], f"{counted[1]} {asked['alerts']}")
        clouds = seen["feeds"].get("test_clouds|test_source", {}).get("last_day")
        away = seen["feeds"].get("user_away|user_away", {}).get("last_day")
        check("a feed has its requests, bytes, stored pictures and unchanged answers; one that fails, its failures", bool(clouds) and clouds[0] >= 3 and clouds[1] > 0 and clouds[2] >= 2 and clouds[3] >= 1 and bool(away) and away[4] >= 1 and away[2] == 0, f"{clouds} {away}")
        tiles_feed = seen["feeds"].get("user_tiles|user_tiles", {}).get("last_day")
        check("a frame of tiles counts each tile, and a test of a layer counts for no feed", bool(tiles_feed) and tiles_feed[0] >= 8 and "user_trial_run|user_trial_run" not in seen["feeds"] and "user__trial|user_trial_run" not in seen["feeds"], str(tiles_feed))
        alerts_feed = seen["feeds"].get("areas|test_alerts", {}).get("last_day")
        check("an area feed counts the same areas again as nothing new", bool(alerts_feed) and alerts_feed[2] >= 1 and alerts_feed[3] >= 1 and alerts_feed[4] >= 1, str(alerts_feed))
        check("the limits come with the numbers", seen["limits"]["requests_per_day"] == policy.BUDGET_PER_DAY and seen["limits"]["alert_checks_per_day"] == policy.ALERTS_PER_DAY and seen["limits"]["cache_max_mb"] == manager.settings["cache_max_mb"])
        rain = next((c for c in seen["cache"] if c["layer"] == "test_rain"), None)
        check("each feed's cache now, and what it needs when full", rain is not None and rain["needs_frames"] == 5 and (rain["frames"] == 0 or rain["needs_bytes"] > 0), json.dumps(rain))
        # a folder that belongs to no feed any more is found, and only such a folder can be deleted
        stray = cache.feed_dir(manager.root, "user_long_gone", "user_long_gone")
        os.makedirs(stray)
        with open(os.path.join(stray, "20261201T0000Z.png"), "wb") as fh:
            fh.write(b"x" * 1234)
        seen = await manager.async_stats()
        check("a folder left behind is listed with its size", {"layer": "user_long_gone", "source": "user_long_gone", "files": 1, "bytes": 1234} in seen["left_over"] and not any(f["layer"] == "test_clouds" for f in seen["left_over"]), json.dumps(seen["left_over"]))
        check("a feed's own folder is not deleted that way", await manager.async_delete_left_over("test_clouds", "test_source") is False and os.path.isdir(cache.feed_dir(manager.root, "test_clouds", "test_source")))
        check("a left-over folder is", await manager.async_delete_left_over("user_long_gone", "user_long_gone") is True and not os.path.exists(stray) and not (await manager.async_stats())["left_over"])
        # a page that watches the counters hears of a change without asking, once for a burst of requests
        pushed = []
        stop_watch = manager.watch_stats(pushed.append)
        await asyncio.sleep(0.2)
        check("a watcher gets the counters at once", len(pushed) == 1 and pushed[0]["limits"]["requests_per_day"] == policy.BUDGET_PER_DAY, str(len(pushed)))
        was = pushed[0]["hosts"][host]["last_day"][0]
        manager._budget.clear()  # noqa: SLF001
        await manager.async_set({"layers": {"test_rain": {"enabled": True}}})
        hold_rain = manager.hold(["test_rain"])
        await cycle(manager, "test_rain")
        await cycle(manager, "test_rain")
        await asyncio.sleep(manager_module.STATS_PUSH_AFTER + 0.6)
        check("and hears of new requests shortly after, in one message", len(pushed) == 2 and pushed[1]["hosts"][host]["last_day"][0] >= was + 2, f"{len(pushed)} {pushed[-1]['hosts'][host]['last_day'][0]} {was}")
        stop_watch()
        await cycle(manager, "test_rain")
        await asyncio.sleep(manager_module.STATS_PUSH_AFTER + 0.4)
        check("a watcher that stopped hears no more", len(pushed) == 2)
        hold_rain()

        # one source of a layer is cleared alone
        await manager.async_set({"layers": {"test_clouds": {"enabled": True}}})
        hold_clouds = manager.hold(["test_clouds"])
        manager._budget.clear()  # noqa: SLF001
        await cycle(manager, "test_clouds")
        had = len(manager.frames("test_clouds")["frames"])
        await manager.async_clear("test_clouds", "nope")
        kept_after = len(manager.frames("test_clouds")["frames"])
        await manager.async_clear("test_clouds", "test_source")
        check("clear takes one source of a layer", had >= 1 and kept_after == had and not manager.frames("test_clouds")["frames"], f"{had} {kept_after}")
        hold_clouds()

        release()
        sent_before = len(manager._budget.get(host, []))  # noqa: SLF001
        await async_unload_weather_layers(hass)
        check("the manager stops", manager_of(hass) is None)
        # a restart: the counters are read again, and the day's requests are the budget's again
        written = os.path.join(config, ".cache", "lcards", "weather", "stats.json")
        check("the counters are written when it stops", os.path.exists(written))
        await async_setup_weather_layers(hass)
        again = manager_of(hass)
        back = (await again.async_stats())["hosts"][host]["last_day"]
        check("after a restart the counters are as they were", back[0] == len(source.requests) and again is not manager, f"{back} {len(source.requests)}")
        check("and the budget has the day's requests again", len(again._budget.get(host, [])) == back[0] and back[0] > 0 and len(again._alert_checks.get(host, [])) == back[1], f"{len(again._budget.get(host, []))} {back} {sent_before}")  # noqa: SLF001
        await async_unload_weather_layers(hass)
    finally:
        await session.close()
        await runner.cleanup()
        await hass.async_stop(force=True)
        shutil.rmtree(config, ignore_errors=True)

    failed = [c for c in CHECKS if not c[1]]
    print(f"\n{len(CHECKS) - len(failed)} of {len(CHECKS)} checks passed")
    return 1 if failed else 0


sys.exit(asyncio.run(main()))
