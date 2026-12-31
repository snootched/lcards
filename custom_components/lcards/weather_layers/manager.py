"""Weather layers: the manager.

Holds what is in use, runs the schedule, fetches inside the request budget,
stores frames and answers the endpoint. Every decision is asked of policy.py;
every file is touched in an executor job through cache.py; every request goes
through fetcher.py.

One manager exists while the config entry is set up (``hass.data``); the views
and websocket commands are registered once at start and look it up per request.
"""
from __future__ import annotations

import asyncio
import base64
import contextvars
import json
import logging
import random
import time
from datetime import timedelta
from email.utils import parsedate_to_datetime

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_state_change_event, async_track_time_interval

from ..const import DOMAIN, DOMAIN_VERSION
from . import areas, cache, policy, reproject, stats
from .fetcher import FetchError, TooLarge, async_get, async_get_guarded, guarded_session
from .store import WeatherStore

_LOGGER = logging.getLogger(__name__)

CAPABILITY = "weather_layers"
DATA = f"{DOMAIN}_weather"
TICK = timedelta(seconds=15)
EVENT = "lcards_event"
USE_WRITE_EVERY = 600.0
RETRY_AFTER = 10
# The layer name a test of a user layer runs under: nothing of it is stored.
TRIAL = "user__trial"
# The counters are written this often, and when Home Assistant stops (seconds)
STATS_WRITE_EVERY = 600.0
# A page that watches the counters hears of a change this long after the first one (seconds: a
# frame of 64 tiles is one message, not 64), and once a minute anyway (the last 24 hours move on)
STATS_PUSH_AFTER = 2.0
STATS_PUSH_EVERY = 60.0
# Left-over folders are looked for again this often while a page watches (seconds)
LEFT_OVER_EVERY = 60.0
# The fetch a request belongs to, for the counters: {"key", "requests", "stored"}. Each task has its
# own (a check, an on-demand fetch, a legend), and the tiles of one frame share their frame's.
_COUNTING: contextvars.ContextVar = contextvars.ContextVar("lcards_weather_counting", default=None)
# What a user who is no administrator reads in place of a user layer's error: the real text can name its host
HIDDEN_ERROR = "the last fetch failed"
# An area feed counts as in use this long after the last page asked for it (a page that
# cannot hold a subscription open still keeps it fresh)
AREA_USE = 900.0
# A feed of the user's own that was just added counts as in use this long: one check
ADDED_USE = 45.0
# The zones an alert names are asked for a few at a time, this far apart (seconds), and pages hear of them this often
ZONES_AT_A_TIME = 10
ZONE_APART = 2.0
ZONES_TELL_EVERY = 120.0
# answers that mean "not now", for every zone; and how many zones may fail one after the other before all of them wait
ZONE_REFUSED = (401, 403, 429, 503)
ZONES_FAIL_MOST = 3


def _areas_file(root: str, fid: str) -> str | None:
    import os  # noqa: PLC0415

    # (the id becomes a file name: only one that is a feed id)
    return os.path.join(root, "areas", f"{fid}.json") if areas.valid_id(fid) else None


def _write_areas(root: str, fid: str, held: dict | None) -> None:
    """Keep a feed's areas for the next start, or remove them (blocking)."""
    import os  # noqa: PLC0415

    path = _areas_file(root, fid)
    if path is None:
        return
    try:
        if held is None:
            if os.path.exists(path):
                os.remove(path)
            return
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path + ".tmp", "w", encoding="utf-8") as handle:
            json.dump(held, handle, separators=(",", ":"))
        os.replace(path + ".tmp", path)
    except OSError:
        _LOGGER.debug("LCARdS weather: could not write the areas of %s", fid, exc_info=True)


def _read_areas(root: str, fids: list) -> dict:
    """The areas kept for each feed (blocking); a file that does not read is skipped."""
    import os  # noqa: PLC0415

    out = {}
    for fid in fids:
        path = _areas_file(root, fid)
        if path is None or not os.path.exists(path):
            continue
        try:
            with open(path, encoding="utf-8") as handle:
                held = json.load(handle)
            if isinstance(held.get("areas"), list) and isinstance(held.get("fetched"), (int, float)):
                out[fid] = {"read": held["areas"], "fetched": float(held["fetched"]), "unsent": int(held.get("unsent") or held.get("dropped") or 0), "bare": int(held.get("bare") or 0)}
        except (OSError, ValueError, AttributeError):
            continue
    return out


def _http_time(text) -> float | None:
    """A date header as a time, or None."""
    try:
        return parsedate_to_datetime(text).timestamp() if text else None
    except (TypeError, ValueError):
        return None


def _zones_file(root: str) -> str:
    import os  # noqa: PLC0415

    return os.path.join(root, "areas", "_zones.json")


def _read_zones(root: str) -> dict:
    """The zone outlines kept (blocking); an unreadable file is none."""
    import os  # noqa: PLC0415

    try:
        with open(_zones_file(root), encoding="utf-8") as handle:
            held = json.load(handle)
        return {k: v for k, v in held.items() if isinstance(v, dict)} if isinstance(held, dict) else {}
    except (OSError, ValueError):
        return {}


def _write_zones(root: str, zones: dict) -> None:
    """Keep the zone outlines (blocking)."""
    import os  # noqa: PLC0415

    path = _zones_file(root)
    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(f"{path}.tmp", "w", encoding="utf-8") as handle:
            json.dump(zones, handle, separators=(",", ":"))
        os.replace(f"{path}.tmp", path)
    except OSError:
        _LOGGER.debug("LCARdS weather: could not write the zone outlines", exc_info=True)


class WeatherManager:
    """The loaded catalogue, settings, cache indexes and the schedule."""

    def __init__(self, hass: HomeAssistant, catalogue: dict, root: str) -> None:
        self.hass = hass
        # The built-in catalogue, and the one in use: with the user's own layers while they are allowed.
        self.base = catalogue
        self.catalogue = catalogue
        self.root = root
        self._guarded = None           # the session user layers are fetched with
        self._trial: dict | None = None  # a test of a user layer in progress: its scratch index, state and result
        self._area_state: dict = {}    # area feed -> {"next", "failures", "error", "fetched", "read", "areas", "dropped", "waiting"} (`read`: as received, `areas`: what a page gets)
        self._zones: dict = {}         # zone -> {"shape", "at", "fetched"}: the outlines alerts name (the United States)
        self._zones_next = 0.0         # when zones may be asked for again after the source refused
        self._zones_failed = 0
        self._zones_aside: dict = {}   # zone -> (when it may be asked for again, how often it failed)
        self._zones_told = 0.0
        self._zones_busy = False
        self._entity_unsub = None      # the watch on the entities whose alerts are a feed
        self._area_subs: dict = {}     # area feed -> open subscriptions naming it
        self._area_used: dict = {}     # area feed -> when a page last asked for it
        self._area_busy: set = set()
        self._user_budget: dict = {}   # host -> {"frames", "requests"} of user layers
        self.store = WeatherStore(hass, catalogue)
        self.indexes: dict = {}
        self._caps: dict = {}          # (layer, source) -> {"data", "at"}
        self._state: dict = {}         # layer -> schedule and status
        self._subs: dict = {}          # layer -> open subscriptions naming it
        self._released: dict = {}      # layer -> when its last subscription closed
        self._budget: dict = {}        # host -> request times
        self._host_sources: dict = {}  # host -> the source last asked there (since the start: for the Usage page's names)
        self._alert_checks: dict = {}  # host -> times of its area feed checks, which do not wait for that budget
        self._busy: set = set()        # layers with a check running
        self._pending: dict = {}       # (layer, time) -> task of an on-demand fetch
        self._use_written: dict = {}
        self._slots = asyncio.Semaphore(policy.MAX_CONCURRENT)
        # Held while frames are stored, dropped or cleared: the file work runs in threads that
        # change the same frame lists, and more than one layer is checked at a time.
        self._cache_lock = asyncio.Lock()
        self._tasks: set = set()
        self._unsub = None
        self.stats = stats.empty()     # what was fetched, by feed and by host (stats.py)
        self._stats_written = time.time()
        self._stats_watchers: set = set()   # pages that watch the counters (the Weather page's Use section)
        self._stats_timer = None            # the push that is due
        self._stats_pushed = 0.0
        self._left_over: tuple = (0.0, [])  # (when looked for, the folders)

    @property
    def settings(self) -> dict:
        return self.store.settings

    # ── Start and stop ───────────────────────────────────────────────────────

    async def async_start(self) -> None:
        await self.store.async_load()
        self.catalogue = policy.effective_catalogue(self.base, self.settings)
        self.indexes = await self.hass.async_add_executor_job(cache.read_all, self.root)
        for (layer, source), index in self.indexes.items():
            # An index rebuilt from file names does not know what its pictures cover: its feed says.
            entry = self.catalogue["layers"].get(layer)
            feed = next((f for f in entry["sources"] if f["source"] == source), None) if entry else None
            extent = policy.extent_of(feed) if feed else None
            for frame in index["frames"]:
                if frame.pop("rebuilt", False) and extent:
                    frame["extent"] = extent
        # the areas fetched before the restart show at once
        held = await self.hass.async_add_executor_job(_read_areas, self.root, list(self.feeds))
        self._zones = await self.hass.async_add_executor_job(_read_zones, self.root)
        for fid, kept in held.items():
            self._ast(fid).update(kept)
            await self._settle(fid)
        self._watch_entities()
        # the counters, and with them what each host was asked in the last day: a restart does not
        # give the daily budget back
        self.stats = stats.roll(stats.read(await self.hass.async_add_executor_job(cache.read_stats, self.root)), time.time())
        now = time.time()
        for host in self.stats["hosts"]:
            sent, checks = stats.host_times(self.stats, host, now)
            if sent:
                self._budget[host], self._alert_checks[host] = sent, checks
        self._unsub = async_track_time_interval(self.hass, self._tick, TICK)

    def _stats_text(self) -> str:
        return json.dumps(stats.roll(self.stats, time.time()), separators=(",", ":"))

    async def async_stop(self) -> None:
        if self._entity_unsub:
            self._entity_unsub()
            self._entity_unsub = None
        if self._unsub:
            self._unsub()
            self._unsub = None
        if self._stats_timer is not None:
            self._stats_timer.cancel()
            self._stats_timer = None
        self._stats_watchers.clear()
        await self.hass.async_add_executor_job(cache.write_stats, self.root, self._stats_text())
        for task in list(self._tasks):
            task.cancel()
        self._tasks.clear()
        if self._guarded is not None:
            await self._guarded.close()
            self._guarded = None

    def _spawn(self, coro) -> asyncio.Task:
        task = self.hass.async_create_background_task(coro, "lcards weather")
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)
        return task

    # ── Lookups ──────────────────────────────────────────────────────────────

    def layer_id(self, text) -> str | None:
        return policy.layer_id(self.catalogue, text)

    def feed(self, layer: str) -> dict | None:
        return policy.feed_of(self.catalogue, self.settings, layer)

    def _folder(self, layer: str, feed: dict) -> str | None:
        return cache.feed_dir(self.root, layer, feed["source"])

    def _index(self, layer: str, feed: dict) -> dict:
        if layer == TRIAL and self._trial is not None:
            return self._trial["index"]
        return self.indexes.setdefault((layer, feed["source"]), cache.empty_index())

    def _st(self, layer: str) -> dict:
        if layer == TRIAL and self._trial is not None:
            return self._trial["state"]
        return self._state.setdefault(layer, {"next": 0.0, "failures": 0, "error": None, "error_at": None, "last_fetch": None, "skip": {}, "failing_since": None})

    def _keys(self) -> list:
        """Every key an error text must not hold: the stored ones, and one typed for a test in progress."""
        trial = [self._trial["key"]] if self._trial is not None and self._trial.get("key") else []
        return [*self.settings["keys"].values(), *trial]

    def _usable(self, layer: str) -> bool:
        state = policy.layer_state(self.catalogue, self.settings, layer)
        return state["enabled"] and state["available"]

    def _in_use(self, layer: str, feed: dict, now: float) -> bool:
        index = self._index(layer, feed)
        step = policy.duration(feed["time"].get("step")) or 0.0
        return policy.in_use(self._subs.get(layer, 0) > 0, self._released.get(layer), index.get("last_used"), now, step)

    # ── In use ───────────────────────────────────────────────────────────────

    @callback
    def hold(self, layers: list):
        """Keep layers in use while a subscription is open; returns the release."""
        held = [lid for lid in {self.layer_id(x) for x in layers} if lid]
        feeds = [fid for fid in {str(x) for x in layers} if fid in self.feeds]
        now = time.time()
        for fid in feeds:
            if not self._area_subs.get(fid):
                self._ast(fid)["next"] = min(self._ast(fid)["next"], now)
            self._area_subs[fid] = self._area_subs.get(fid, 0) + 1
        for lid in held:
            # Only a layer that comes into use is looked at now: one that already was keeps its
            # schedule, however often pages subscribe again (a card showing and hiding a layer).
            feed = self.feed(lid)
            if feed is not None and not self._in_use(lid, feed, now):
                self._st(lid)["next"] = min(self._st(lid)["next"], now)
            self._subs[lid] = self._subs.get(lid, 0) + 1

        @callback
        def _release() -> None:
            now = time.time()
            for lid in held:
                self._subs[lid] = max(0, self._subs.get(lid, 0) - 1)
                if not self._subs[lid]:
                    self._released[lid] = now
            for fid in feeds:
                self._area_subs[fid] = max(0, self._area_subs.get(fid, 0) - 1)
                if not self._area_subs[fid]:
                    self._area_used[fid] = now

        return _release

    def _mark_used(self, layer: str, feed: dict, now: float) -> None:
        """A request through the endpoint counts as use; the time is saved now and then so it survives a restart."""
        index = self._index(layer, feed)
        index["last_used"] = now
        key = (layer, feed["source"])
        if now - self._use_written.get(key, 0.0) > USE_WRITE_EVERY:
            self._use_written[key] = now
            folder = self._folder(layer, feed)
            if folder:
                self.hass.async_add_executor_job(_write_index_quietly, folder, dict(index, frames=list(index["frames"])))

    # ── Area feeds (outlines on a map: areas.py) ─────────────────────────────

    @property
    def feeds(self) -> dict:
        return self.catalogue.get("areas") or {}

    def _ast(self, fid: str) -> dict:
        return self._area_state.setdefault(fid, {"next": 0.0, "failures": 0, "error": None, "fetched": None, "read": [], "unsent": 0, "bare": 0, "areas": [], "dropped": 0, "waiting": 0})

    def area_enabled(self, fid: str) -> bool:
        return bool(((self.settings["areas"].get("feeds") or {}).get(fid) or {}).get("enabled"))

    def _area_refresh(self, fid: str, feed: dict) -> int:
        return areas.refresh_of(fid, feed, self.settings["areas"])

    def area_list(self, admin: bool = True) -> dict:
        """The feed list of the contract. Only an administrator reads why a feed of their own failed."""
        out = areas.public_feeds(self.feeds, self.settings["areas"], {sid: {k: v for k, v in source.items() if k != "auth"} for sid, source in self.catalogue["sources"].items()}, self._area_state)
        now = time.time()
        for fid, feed in out.items():
            if feed["user"] and feed["error"] and not admin:
                feed["error"] = HIDDEN_ERROR
            # (the same words as a layer's status: in use, and the next fetch while it is)
            shown = int(self._area_subs.get(fid, 0))
            using = feed["enabled"] and (shown > 0 or now - self._area_used.get(fid, 0.0) <= AREA_USE)
            feed["displays"] = shown
            feed["in_use"] = bool(using)
            feed["next_fetch"] = policy.iso(max(self._ast(fid)["next"], now)) if using else None
        return out

    def area_answer(self, fid: str, asked_language, admin: bool = True, peek: bool = False) -> tuple[str, dict | None, str | None]:
        """("unknown" | "disabled" | "ok", the page's answer, its tag). Asking counts as use, a peek does not."""
        feed = self.feeds.get(fid)
        if feed is None:
            return "unknown", None, None
        if not self.area_enabled(fid):
            return "disabled", None, None
        now = time.time()
        state = self._ast(fid)
        if not peek:
            if not self._area_subs.get(fid) and now - self._area_used.get(fid, 0.0) > AREA_USE:
                state["next"] = min(state["next"], now)  # it comes into use: looked at on the next tick
            self._area_used[fid] = now
        setting = ((self.settings["areas"].get("feeds") or {}).get(fid) or {}).get("language", "auto")
        lang = areas.language(setting, asked_language, tuple(feed.get("languages") or ("en",)))
        # (what has ended since the fetch is left out without asking again)
        current = [a for a in state["areas"] if a.get("until") is None or a["until"] > now]
        payload = areas.public(fid, current, lang, state["fetched"], state["dropped"], state["waiting"])
        payload["contract"] = policy.CONTRACT
        # (what the card's source tag needs: who made it, and how old is too old)
        source = self.catalogue["sources"].get(feed["source"]) or {}
        payload.update(name=feed["name"], refresh=self._area_refresh(fid, feed), credit={k: v for k, v in source.items() if k != "auth"})
        if state["error"]:
            payload["error"] = state["error"] if admin or not feed.get("user") else HIDDEN_ERROR
        return "ok", payload, areas.etag(payload)

    async def _settle(self, fid: str) -> None:
        """What a page gets of a feed, from what was received and the zone outlines that are here."""
        state = self._ast(fid)
        kept, dropped, waiting = await self.hass.async_add_executor_job(areas.settle, list(state["read"]), dict(self._zones))
        state.update(areas=kept, dropped=dropped + state["unsent"], waiting=waiting)

    def _area_params(self, fid: str, feed: dict) -> dict:
        """The query of a feed's request; a source that answers in one language at a time is asked in the feed's."""
        params = dict(feed.get("params") or {})
        if feed.get("language_param"):
            setting = ((self.settings["areas"].get("feeds") or {}).get(fid) or {}).get("language", "auto")
            params[feed["language_param"]] = areas.language(setting, self.hass.config.language, tuple(feed["languages"]))
        return params

    async def _check_areas(self, fid: str, feed: dict) -> None:
        """One scheduled fetch of an area feed: read, thinned, kept, and announced.

        Pages are told of every fetch, changed or not (each shows when the feed was last
        received; an unchanged set is a 304 for them), and of a failure when it is a new one.
        """
        state = self._ast(fid)
        now = time.time()
        outcome = None
        expires = None
        mark = self._count(stats.feed_key(stats.AREAS, fid), check=True)
        try:
            request = {"url": feed["url"], "params": self._area_params(fid, feed), "headers": {"User-Agent": policy.user_agent(DOMAIN_VERSION)}}
            # (asked only for what changed, while the answer it was given for is still the one held)
            tags = state.get("tags") or {}
            if state["fetched"] and tags.get("params") == request["params"]:
                request["headers"].update(tags["headers"])
            if not self._spend_alert(request["url"], now) or (feed.get("user") and not self._spend_user(request["url"], now)):
                outcome = "wait"
            else:
                most = int(feed["max_mb"]) * 1_000_000 if feed.get("max_mb") else areas.MAX_BYTES
                async with self._slots:
                    status, headers, body = await self._send({"user": bool(feed.get("user")), "source": feed["source"]}, request, most + 1)
                expires = _http_time(headers.get("expires"))
                # (203: the answer is good, and the source says this version of its service will end)
                if status == 203:
                    _LOGGER.warning("LCARdS: the source of weather areas %s says this address will be replaced", fid)
                if status == 304 and request["headers"].get("If-None-Match", request["headers"].get("If-Modified-Since")):
                    stats.add_feed(self.stats, mark["key"], now, unchanged=1)
                    state["fetched"] = now
                    await self._settle(fid)
                elif status not in (200, 203):
                    outcome = f"status {status}"
                else:
                    read, unsent, bare, problem = await self.hass.async_add_executor_job(areas.read_answer, body, feed["reader"], now, most)
                    if problem:
                        outcome = policy.redact(problem, self._keys())
                    else:
                        # (the same areas again is an answer with nothing new)
                        stats.add_feed(self.stats, mark["key"], now, **({"unchanged": 1} if read == state["read"] and state["fetched"] else {"stored": 1}))
                        sent = {name: headers[given] for name, given in (("If-None-Match", "etag"), ("If-Modified-Since", "last-modified")) if headers.get(given)}
                        state.update(read=read, unsent=unsent, bare=bare, fetched=now, tags={"params": request["params"], "headers": sent})
                        await self._settle(fid)
                        await self.hass.async_add_executor_job(_write_areas, self.root, fid, {"fetched": now, "areas": read, "unsent": unsent, "bare": bare})
        except FetchError as err:
            outcome = policy.redact(err, self._keys())
        except asyncio.CancelledError:
            raise
        except Exception as err:  # noqa: BLE001 - one feed's trouble must not stop the schedule
            _LOGGER.exception("LCARdS: weather areas %s", fid)
            outcome = policy.redact(f"{type(err).__name__}: {err}", self._keys())
        finally:
            self._area_busy.discard(fid)
        now = time.time()
        if outcome not in (None, "wait"):
            stats.add_feed(self.stats, mark["key"], now, failed=1)
        self._stats_changed()
        if outcome is None:
            state.update(failures=0, error=None, next=areas.next_after(now, policy.next_check(now, self._area_refresh(fid, feed), random.random()), expires))
            self.hass.bus.async_fire(EVENT, {"action": "weather_areas", "feed": fid})
        elif outcome == "wait":
            state["next"] = policy.next_check(now, self._area_refresh(fid, feed), random.random())
        else:
            state["failures"] += 1
            if state["failures"] == 1:
                _LOGGER.warning("LCARdS: weather areas %s could not be fetched: %s", fid, outcome)
            new = state["error"] != outcome
            state.update(error=outcome, next=areas.next_after(now, now + policy.retry_delay(state["failures"]), expires))
            if new:
                self.hass.bus.async_fire(EVENT, {"action": "weather_areas", "feed": fid})

    def _zones_due(self, fid: str, now: float) -> dict:
        """The zones a feed's alerts name that are not here (or are months old), without those set aside for now."""
        wanted = areas.zones_wanted(self._ast(fid)["read"], self._zones, now)
        return {key: severity for key, severity in wanted.items() if self._zones_aside.get(key, (0.0, 0))[0] <= now}

    async def _fetch_zones(self, fid: str, feed: dict) -> None:
        """A few of the zones a feed's alerts name: each is fetched once and kept.

        They are asked for a few at a time inside the host's budget, those near home first
        (areas.zone_order; where home is stays here), and only while a display shows the feed.
        A zone that fails is set aside and the next one asked for, so one the source cannot give
        does not hold up the rest. All of them wait when the source refuses, or fails several in a row.
        """
        self._count(stats.feed_key(stats.AREAS, fid))
        got = in_a_row = 0
        try:
            home = (self.hass.config.latitude, self.hass.config.longitude)
            order = areas.zone_order(self._zones_due(fid, time.time()), self._zones, home)
            # (as large as the feed's own answer may be: a zone is asked for once and kept thinned for months)
            most = int(feed["max_mb"]) * 1_000_000 if feed.get("max_mb") else areas.MAX_BYTES
            for key in order[:ZONES_AT_A_TIME]:
                now = time.time()
                url = areas.zone_url(key)
                if not self._spend(url, now):
                    break
                problem = None
                try:
                    async with self._slots:
                        status, _headers, body = await self._send({"source": feed["source"]}, {"url": url, "params": {}, "headers": {"User-Agent": policy.user_agent(DOMAIN_VERSION)}}, most)
                    if status not in (200, 404):
                        problem = f"status {status}"
                except TooLarge as err:
                    # (an outline too large to take stays so: kept as a zone without one, like one the source
                    # does not have, and no failure of the source. Three of them in a row paused every outline)
                    _LOGGER.debug("LCARdS: the zone %s of weather areas %s: %s", key, fid, err)
                    status, body = 404, b""
                except FetchError as err:
                    status, problem = None, str(err)
                if problem is not None:
                    failed = self._zones_aside.get(key, (0.0, 0))[1] + 1
                    self._zones_aside[key] = (now + policy.retry_delay(failed), failed)
                    in_a_row += 1
                    _LOGGER.debug("LCARdS: the zone %s of weather areas %s: %s", key, fid, problem)
                    if status in ZONE_REFUSED or in_a_row >= ZONES_FAIL_MOST:
                        raise FetchError(problem)
                    await asyncio.sleep(ZONE_APART)
                    continue
                in_a_row = 0
                self._zones_aside.pop(key, None)
                zone = await self.hass.async_add_executor_job(areas.read_zone, body) if status == 200 else None
                # (one the source does not have, or has no outline for, is not asked for again for a week)
                self._zones[key] = {**(zone or {"shape": []}), "fetched": now}
                got += 1
                await asyncio.sleep(ZONE_APART)
            self._zones_failed = 0
        except FetchError as err:
            self._zones_failed += 1
            self._zones_next = time.time() + policy.retry_delay(self._zones_failed)
            if self._zones_failed == 1:
                _LOGGER.warning("LCARdS: the outlines of weather areas %s are paused, the source answers: %s", fid, policy.redact(err, self._keys()))
        finally:
            self._zones_busy = False
        if not got:
            return
        await self.hass.async_add_executor_job(_write_zones, self.root, dict(self._zones))
        await self._settle(fid)
        now = time.time()
        # (every message makes each page read the whole feed: now and then, and when the last zone is here)
        if now - self._zones_told > ZONES_TELL_EVERY or not self._zones_due(fid, now):
            self._zones_told = now
            self.hass.bus.async_fire(EVENT, {"action": "weather_areas", "feed": fid})

    # ── Alerts from an entity ────────────────────────────────────────────────

    @callback
    def _watch_entities(self) -> None:
        """Follow the entities whose alerts are a feed, and the places they speak for."""
        if self._entity_unsub:
            self._entity_unsub()
            self._entity_unsub = None
        named: dict = {}
        for fid, feed in self.feeds.items():
            if feed.get("entity") and self.area_enabled(fid):
                named.setdefault(feed["entity"], set()).add(fid)
                named.setdefault(feed["place"], set()).add(fid)
                self._read_entity(fid, feed)
        if not named:
            return

        @callback
        def _changed(event) -> None:
            for fid in named.get(event.data["entity_id"], ()):
                feed = self.feeds.get(fid)
                if feed is not None and feed.get("entity"):
                    self._read_entity(fid, feed)

        self._entity_unsub = async_track_state_change_event(self.hass, list(named), _changed)

    @callback
    def _read_entity(self, fid: str, feed: dict) -> None:
        """An entity's alerts as they are now; pages hear of a change, and now and then that it still answers."""
        state, now = self._ast(fid), time.time()
        held, place = self.hass.states.get(feed["entity"]), self.hass.states.get(feed["place"])
        lat, lon = (place.attributes.get("latitude"), place.attributes.get("longitude")) if place else (None, None)
        error = None
        if held is None or held.state == "unavailable":
            error = f"{feed['entity']} is not available"
        elif not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
            error = f"{feed['place']} has no position"
        before = (state["areas"], state["error"])
        if error is None:
            read = areas.entity_areas(feed["entity"], held.state, dict(held.attributes), [round(float(lon), 4), round(float(lat), 4)], place.attributes.get("friendly_name"), now)
            state.update(read=read, areas=read, dropped=0, waiting=0, fetched=now, failures=0)
        due = state["next"] <= now
        state.update(error=error, next=now + self._area_refresh(fid, feed))
        if due or before != (state["areas"], state["error"]):
            self.hass.bus.async_fire(EVENT, {"action": "weather_areas", "feed": fid})

    # ── Schedule ─────────────────────────────────────────────────────────────

    @callback
    def _tick(self, _now=None) -> None:
        now = time.time()
        if now - self._stats_written > STATS_WRITE_EVERY:
            self._stats_written = now
            self.hass.async_add_executor_job(cache.write_stats, self.root, self._stats_text())
        if self._stats_watchers and now - self._stats_pushed > STATS_PUSH_EVERY:
            self._stats_changed()
        # (alerts first: two requests run at a time, and a picture can take a while)
        for fid, feed in self.feeds.items():
            state = self._ast(fid)
            if fid in self._area_busy or not self.area_enabled(fid):
                continue
            if not self._area_subs.get(fid) and now - self._area_used.get(fid, 0.0) > AREA_USE:
                continue
            if feed["reader"] == "nws" and state["next"] > now and not self._zones_busy and self._zones_next <= now and self._zones_due(fid, now):
                self._zones_busy = True
                self._spawn(self._fetch_zones(fid, feed))
            if state["next"] > now:
                continue
            if feed.get("entity"):
                self._read_entity(fid, feed)
                continue
            self._area_busy.add(fid)
            self._spawn(self._check_areas(fid, feed))
        for layer in self.catalogue["layers"]:
            if layer in self._busy or not self._usable(layer):
                continue
            feed = self.feed(layer)
            if feed is None or self._st(layer)["next"] > now or not self._in_use(layer, feed, now):
                continue
            self._busy.add(layer)
            self._spawn(self._check(layer, feed))

    async def _check(self, layer: str, feed: dict, force: bool = False) -> None:
        """One scheduled look at a layer: the newest frame first, else one older frame."""
        state = self._st(layer)
        mark = self._count(stats.feed_key(layer, feed["source"]))
        try:
            async with self._slots:
                outcome = await self._check_once(layer, feed, force)
            if outcome not in (None, "wait"):
                # (an error that is returned can repeat a key as well as one that is raised: a WMS exception text does)
                outcome = policy.redact(outcome, self._keys())
        except FetchError as err:
            outcome = policy.redact(err, self._keys())
        except asyncio.CancelledError:
            raise
        except Exception as err:  # noqa: BLE001 - one layer's trouble must not stop the schedule
            _LOGGER.exception("LCARdS: weather layer %s", layer)
            outcome = policy.redact(f"{type(err).__name__}: {err}", self._keys())
        finally:
            self._busy.discard(layer)
        now = time.time()
        if outcome is None and mark["requests"] and not mark["stored"]:
            stats.add_feed(self.stats, mark["key"], now, unchanged=1)   # asked, and nothing new came of it
        elif outcome not in (None, "wait"):
            stats.add_feed(self.stats, mark["key"], now, failed=1)
        self._stats_changed()
        if outcome is None:
            was_failing = state["failures"] > 0
            state.update(failures=0, error=None, error_at=None, failing_since=None, next=policy.next_check(now, feed["refresh"], random.random()))
            if was_failing:
                # (it works again: a card takes UPDATE FAILED off the layer's tag)
                self.hass.bus.async_fire(EVENT, {"action": "weather_status", "layer": layer})
        elif outcome == "wait":  # over the request budget: the next cycle
            state["next"] = policy.next_check(now, feed["refresh"], random.random())
        else:
            state["failures"] += 1
            if state["failures"] == 1:  # one warning per streak, not per attempt
                _LOGGER.warning("LCARdS: weather layer %s could not be fetched: %s", layer, outcome)
                # Open pages read the layer's frame list again: it says the layer fails (never why:
                # the reason is in the status, and a user layer's only for an administrator)
                self.hass.bus.async_fire(EVENT, {"action": "weather_status", "layer": layer})
            state.update(error=outcome, error_at=now, next=now + policy.retry_delay(state["failures"]))
            if state["failing_since"] is None:
                state["failing_since"] = now
            if feed.get("user") and policy.should_pause(state["failing_since"], now):
                await self._pause(feed["source"])

    async def _pause(self, source: str) -> None:
        """A user layer that failed for a day is not asked for again until an administrator resumes it."""
        if source in self.settings["paused"]:
            return
        _LOGGER.warning("LCARdS: the user weather layer %s has failed for a day and is paused", source)
        self.settings["paused"][source] = time.time()
        await self.store.async_save()
        self.hass.bus.async_fire(EVENT, {"action": "weather_settings"})

    async def _check_once(self, layer: str, feed: dict, force: bool) -> str | None:
        now = time.time()
        if feed["time"]["mode"] == "latest":
            return await self._fetch_latest(layer, feed, force)
        caps = await self._capabilities(layer, feed, fresh=True)
        if caps == "wait":
            return "wait"
        index = self._index(layer, feed)
        state = self._st(layer)
        state["skip"] = {t: until for t, until in state["skip"].items() if until > now}
        frames = index["frames"]
        if feed["time"]["mode"] == "forecast" and caps:
            # A frame from a run that a newer one has replaced counts as missing.
            frames = [f for f in frames if f.get("run") == policy.run_for(caps, f["time"])]
        wanted = policy.wanted_times(feed, self.settings["layers"].get(layer), caps, now)
        target = policy.next_fetch(wanted, frames, state["skip"], policy.renew_rule(feed, now))
        if target is None:
            return None
        return await self._fetch_frame(layer, feed, target, caps)

    async def _capabilities(self, layer: str, feed: dict, fresh: bool = False):
        """The source's own list of times, read again at most once per refresh."""
        key = (layer, feed["source"])
        request = policy.capabilities_request(feed, DOMAIN_VERSION, *self._auth(feed))
        if request is None:
            return None
        held = self._caps.get(key)
        now = time.time()
        if held and (not fresh or now - held["at"] < feed["refresh"] * 0.9):
            return held["data"]
        if not self._spend(request["url"], now):
            return held["data"] if held else "wait"
        status, _headers, body = await self._send(feed, request, 2_000_000)
        if status != 200:
            raise FetchError(f"capabilities: status {status}")
        data = policy.read_capabilities(body)
        if not data["times"]:
            raise FetchError("capabilities: the source lists no times")
        self._caps[key] = {"data": data, "at": now}
        return data

    async def _send(self, feed: dict | None, request: dict, limit: int = policy.MAX_BYTES) -> tuple:
        """One request: a user layer's through the guarded session, any other through Home Assistant's own."""
        trial = self._trial is not None and feed is self._trial["feed"]
        if trial:
            self._trial["requests"] += 1
        if feed is not None and feed.get("user"):
            # (an address that is refused is never sent: nothing to count)
            problem = policy.url_problem(request["url"], bool(self.settings["allow_local_sources"]))
            if problem:
                raise FetchError(problem)
        # Counted here, the one place every request passes: what the host was asked, and for which feed
        mark = None if trial else _COUNTING.get()
        now = time.time()
        stats.add_host(self.stats, policy.host_of(request["url"]), now, requests=1, alerts=1 if mark and mark["check"] else 0)
        if mark:
            mark["requests"] += 1
            # (whose host this is, for the page: a layer's key names its source, an area feed has one)
            kind, _, name = mark["key"].partition("|")
            source = (self.feeds.get(name) or {}).get("source") if kind == stats.AREAS else name
            if source:
                self._host_sources[policy.host_of(request["url"])] = source
            stats.add_feed(self.stats, mark["key"], now, requests=1)
        if feed is None or not feed.get("user"):
            reply = await async_get(async_get_clientsession(self.hass), request, limit)
        else:
            if self._guarded is None:
                self._guarded = guarded_session(lambda: bool(self.settings["allow_local_sources"]))
            auth = self._auth(feed)[0] or {}
            secret = (auth["name"],) if auth.get("in") == "header" and auth.get("name") else ()
            reply = await async_get_guarded(self._guarded, request, bool(self.settings["allow_local_sources"]), limit, secret)
        if mark:
            stats.add_feed(self.stats, mark["key"], time.time(), bytes=stats.wire_bytes(reply[1], reply[2]))
        self._stats_changed()
        return reply

    # ── The counters, live ───────────────────────────────────────────────────

    @callback
    def _stats_changed(self) -> None:
        """Something that the Use section shows changed: its watchers hear of it shortly, once."""
        if not self._stats_watchers or self._stats_timer is not None:
            return
        self._stats_timer = self.hass.loop.call_later(STATS_PUSH_AFTER, lambda: self._spawn(self._push_stats()))

    async def _push_stats(self) -> None:
        self._stats_timer = None
        if not self._stats_watchers:
            return
        self._stats_pushed = time.time()
        payload = await self.async_stats()
        for send in list(self._stats_watchers):
            try:
                send(payload)
            except Exception:  # noqa: BLE001 - one page's trouble is not another's
                self._stats_watchers.discard(send)

    @callback
    def watch_stats(self, send):
        """Send the counters to ``send`` now and whenever they change; returns the stop."""
        self._stats_watchers.add(send)
        self._spawn(self._first_stats(send))

        @callback
        def _stop() -> None:
            self._stats_watchers.discard(send)

        return _stop

    async def _first_stats(self, send) -> None:
        payload = await self.async_stats()
        if send in self._stats_watchers:
            send(payload)

    def _count(self, key: str, check: bool = False) -> dict:
        """Requests sent from here on, in this task, belong to this feed (stats.feed_key).

        ``check``: they are checks of an area feed, which have a daily limit of their own. The
        outlines an alert names are the same feed's requests, and not checks.
        """
        mark = {"key": key, "check": check, "requests": 0, "stored": 0}
        _COUNTING.set(mark)
        return mark

    def _spend_user(self, url: str, now: float, cost: int = 1) -> bool:
        """The user layers' own hourly budget to a host: one frame of ``cost`` requests."""
        host = policy.host_of(url)
        held = self._user_budget.get(host, {"frames": [], "requests": []})
        allowed, frames, requests = policy.user_budget_allows(held["frames"], held["requests"], now, cost)
        self._user_budget[host] = {"frames": frames, "requests": requests}
        return allowed

    def _auth(self, feed: dict) -> tuple:
        """(where a feed's key goes, the key). A test has its own of both: the layer as written, not the saved one."""
        if self._trial is not None and feed is self._trial["feed"]:
            return self._trial["auth"], self._trial["key"]
        source = self.catalogue["sources"].get(feed["source"], {})
        return source.get("auth"), self.settings["keys"].get(feed["source"])

    def _limit(self, name: str) -> int:
        """A daily limit to one host: the integration's own, unless a development catalogue names another."""
        return policy.limits({}, self.base.get("limits"))[name]

    def _spend(self, url: str, now: float) -> bool:
        host = policy.host_of(url)
        allowed, kept = policy.budget_allows(self._budget.get(host, []), now, per_day=self._limit("requests_per_day"))
        self._budget[host] = kept
        return allowed

    def _spend_alert(self, url: str, now: float) -> bool:
        """An area feed's check: ahead of the pictures, under a ceiling of its own."""
        host = policy.host_of(url)
        allowed, checks, sent = policy.alert_allows(self._alert_checks.get(host, []), self._budget.get(host, []), now, self._limit("alert_checks_per_day"))
        self._alert_checks[host], self._budget[host] = checks, sent
        return allowed

    async def _fetch_frame(self, layer: str, feed: dict, target: float, caps, again: bool = True) -> str | None:
        """Fetch and store one dated or forecast frame. Returns None, "wait" or an error text."""
        run = None
        if feed["time"]["mode"] == "forecast":
            run = policy.run_for(caps or {}, target)
            if run is None:
                return "no model run covers that time"
        now = time.time()
        if feed["fetch"]["type"] == "xyz":
            made = await self._fetch_tiles(feed, target, run)
            if isinstance(made, str):
                return made
            frame = policy.frame_record(target, run, feed["time"].get("basis", "observed"), now, len(made), "png", False, None, policy.extent_of(feed))
            await self._store(layer, feed, frame, made)
            return None
        request = policy.frame_request(feed, DOMAIN_VERSION, target, run, None, None, *self._auth(feed))
        if not self._spend(request["url"], now) or (feed.get("user") and not self._spend_user(request["url"], now)):
            return "wait"
        status, headers, body = await self._send(feed, request)
        kind, detail = policy.classify_reply(status, headers.get("content-type"), body[:600])
        if kind == "nomatch" and again and caps is not None:
            # The run has gone or does not cover the time: read the list again, ask once more.
            self._caps.pop((layer, feed["source"]), None)
            caps = await self._capabilities(layer, feed, fresh=True)
            if caps == "wait":
                return "wait"
            return await self._fetch_frame(layer, feed, target, caps, again=False)
        if kind != "frame":
            return detail or kind
        decodes, transparent = await self.hass.async_add_executor_job(cache.inspect, body)
        if not decodes:
            return "the reply does not decode as a picture"
        state = self._st(layer)
        settle = policy.duration(feed["time"].get("settle"))
        if transparent and settle is not None and now - target < settle:
            # Not published yet: nothing is stored, and it is asked for again next cycle.
            state["skip"][target] = now + feed["refresh"] * 0.9
            return None
        if not transparent and policy.needs_reprojection(feed):
            body = await self._reproject(feed, body)
            if body is None:
                return "the picture could not be re-projected"
            detail = "png"
        frame = policy.frame_record(target, run, feed["time"].get("basis", "observed"), now, 0 if transparent else len(body), detail, transparent, None, policy.extent_of(feed))
        await self._store(layer, feed, frame, None if transparent else body)
        return None

    async def _reproject(self, feed: dict, body: bytes) -> bytes | None:
        """A Web Mercator picture as the equirectangular PNG the cache keeps."""
        box = policy.extent_of(feed) or [-180.0, -90.0, 180.0, 90.0]
        return await self.hass.async_add_executor_job(reproject.picture_to_frame, body, policy.picture_plan(feed), box, feed["size"])

    async def _fetch_tiles(self, feed: dict, target, run) -> bytes | str:
        """One frame of a tile source: its tiles fetched, stitched and re-projected. PNG bytes, "wait" or an error text."""
        plan = policy.tile_plan(feed)
        if plan is None:
            return "no zoom level fits this layer"
        requests = policy.tile_requests(feed, DOMAIN_VERSION, plan, target, run, *self._auth(feed))
        now = time.time()
        if not self._spend(requests[0]["url"], now) or not self._spend_user(requests[0]["url"], now, len(requests)):
            return "wait"
        tiles: dict = {}
        errors: list = []

        async def one(request: dict) -> None:
            try:
                status, headers, body = await self._send(feed, request, policy.TILE_BYTES)
            except FetchError as err:
                errors.append(str(err))
                return
            kind, detail = policy.classify_reply(status, headers.get("content-type"), body[:600])
            if kind == "frame":
                tiles[(request["x"], request["y"])] = body
            elif status not in (204, 404):  # (a tile with nothing in it is often simply not there)
                errors.append(detail or kind)

        for start in range(0, len(requests), 4):
            await asyncio.gather(*(one(request) for request in requests[start:start + 4]))
        problem = policy.tiles_problem(len(requests), len(tiles), errors)
        if problem:
            return problem
        box = policy.extent_of(feed) or [-180.0, -90.0, 180.0, 90.0]
        made, _placed = await self.hass.async_add_executor_job(reproject.tiles_to_frame, tiles, plan, box, feed["size"])
        return made if made is not None else "the tiles do not decode as pictures"

    async def _fetch_latest(self, layer: str, feed: dict, force: bool) -> str | None:
        """A newest-only source: one conditional request; an unchanged reply stores nothing."""
        index = self._index(layer, feed)
        now = time.time()
        if not force and isinstance(index.get("expires"), (int, float)) and index["expires"] > now:
            return None  # the source said its picture is good until then
        if feed["fetch"]["type"] == "xyz":
            # Tiles carry no one time or tag to ask about: the frame is the tiles as they are now.
            made = await self._fetch_tiles(feed, None, None)
            if isinstance(made, str):
                return made
            when, basis = policy.frame_time(feed, now)
            await self._store(layer, feed, policy.frame_record(when, None, basis, now, len(made), "png", False, None, policy.extent_of(feed)), made)
            return None
        request = policy.frame_request(feed, DOMAIN_VERSION, None, None, index.get("etag"), index.get("modified"), *self._auth(feed))
        if not self._spend(request["url"], now) or (feed.get("user") and not self._spend_user(request["url"], now)):
            return "wait"
        status, headers, body = await self._send(feed, request)
        age = policy.max_age(headers.get("cache-control"))
        index["expires"] = now + age if age else None
        kind, detail = policy.classify_reply(status, headers.get("content-type"), body[:600])
        if kind == "unchanged":
            self._st(layer)["last_fetch"] = now
            return None
        if kind != "frame":
            return detail or kind
        decodes, transparent = await self.hass.async_add_executor_job(cache.inspect, body)
        if not decodes or transparent:
            return "the reply does not decode as a picture" if not decodes else "the picture is empty"
        modified = None
        if headers.get("last-modified"):
            try:
                modified = parsedate_to_datetime(headers["last-modified"]).timestamp()
            except (TypeError, ValueError):
                modified = None
        sidecar = None
        side = policy.sidecar_request(feed, DOMAIN_VERSION)
        if side is not None and self._spend(side["url"], now):
            try:
                side_status, _h, side_body = await self._send(feed, side, 1_000_000)
                sidecar = json.loads(side_body) if side_status == 200 else None
            except (FetchError, ValueError):
                sidecar = None
        when, basis = policy.frame_time(feed, now, modified, sidecar)
        index["etag"] = headers.get("etag")
        index["modified"] = headers.get("last-modified")
        if policy.needs_reprojection(feed):
            body = await self._reproject(feed, body)
            if body is None:
                return "the picture could not be re-projected"
            detail = "png"
        frame = policy.frame_record(when, None, basis, now, len(body), detail, False, headers.get("etag"), policy.extent_of(feed))
        await self._store(layer, feed, frame, body)
        return None

    async def async_try(self, lid, entry, key=None) -> dict:
        """Test a user layer as written: fetch its newest picture through the same guards and budgets, store nothing.

        ``key`` is a key to test with. It is sent to the source and kept nowhere: not
        stored, not logged, and taken out of the error text. Without one the stored key
        is sent, and only to the host it was stored for (``policy.trial_key``).

        Returns ``{"ok": True, "picture": a data URL (at most 1024 wide), "width", "height",
        "bytes", "requests", "seconds", "time", "extent"}`` or ``{"ok": False, "error"}``.
        """
        if not self.settings["allow_user_layers"]:
            return {"ok": False, "error": "your own layers are not allowed yet"}
        if self._trial is not None:
            return {"ok": False, "error": "another test is running"}
        entry = entry if isinstance(entry, dict) else {}
        made, problem = policy.read_user_layer(lid, entry.get("layer"), entry.get("source"), self.base, bool(self.settings["allow_local_sources"]))
        if made is None:
            return {"ok": False, "error": problem}
        layer, source = made
        secret = policy.trial_key(self.settings, lid, layer, key)
        if source.get("requires_key") and not secret:
            return {"ok": False, "error": "this source needs a key: enter the key to test with (a stored key is only sent to the address it was stored for)"}
        feed = {k: layer[k] for k in ("source", "fetch", "time", "refresh", "history", "history_step", "size", "coverage", "extent") if k in layer}
        feed["user"] = True
        started = time.time()
        hidden = [*self.settings["keys"].values(), secret]
        trial = self._trial = {
            "feed": feed, "auth": source.get("auth"), "key": secret, "index": cache.empty_index(), "frame": None, "data": None, "requests": 0,
            "state": {"next": 0.0, "failures": 0, "error": None, "error_at": None, "last_fetch": None, "skip": {}, "failing_since": None},
        }
        try:
            if feed["time"]["mode"] == "latest":
                error = await self._fetch_latest(TRIAL, feed, True)
            else:
                caps = await self._capabilities(TRIAL, feed, fresh=True)
                target = None if caps == "wait" else policy.newest_time(feed, caps, started)
                error = "wait" if caps == "wait" else "the source lists no time to ask for" if target is None else await self._fetch_frame(TRIAL, feed, target, caps)
        except FetchError as err:
            error = str(err)
        except Exception as err:  # noqa: BLE001 - a test reports whatever went wrong
            # (no traceback in the log: an exception can carry the address it was sent to, key and all)
            _LOGGER.debug("LCARdS weather: a user layer test failed (%s)", type(err).__name__)
            error = f"{type(err).__name__}: {err}"
        finally:
            self._trial = None
            self._caps.pop((TRIAL, feed["source"]), None)
        if error == "wait":
            error = "the request limit for this host is used up for now: try again later"
        if error:
            return {"ok": False, "error": policy.redact(error, hidden), "requests": trial["requests"]}
        frame, data = trial["frame"], trial["data"]
        if frame is None or data is None:
            return {"ok": False, "error": "the source answered with an empty picture", "requests": trial["requests"]}
        seen = await self.hass.async_add_executor_job(reproject.preview, data)
        if seen is None:
            return {"ok": False, "error": "the picture does not decode", "requests": trial["requests"]}
        small, width, height = seen
        return {
            "ok": True, "picture": "data:image/png;base64," + base64.b64encode(small).decode("ascii"),
            "width": width, "height": height, "bytes": len(data), "requests": trial["requests"],
            "seconds": round(time.time() - started, 2), "time": policy.iso(frame["time"]), "extent": frame.get("extent"),
        }

    async def _store(self, layer: str, feed: dict, frame: dict, data) -> None:
        if layer == TRIAL:
            if self._trial is not None:
                self._trial["frame"], self._trial["data"] = frame, data
            return
        folder = self._folder(layer, feed)
        if folder is None:
            return
        async with self._cache_lock:
            await self.hass.async_add_executor_job(cache.store_frame, folder, self._index(layer, feed), frame, data)
        mark = _COUNTING.get()
        if mark:
            mark["stored"] += 1
        stats.add_feed(self.stats, stats.feed_key(layer, feed["source"]), time.time(), stored=1)
        self._stats_changed()
        self._st(layer)["last_fetch"] = frame["fetched"]
        await self._evict()
        self.hass.bus.async_fire(EVENT, {"action": "weather_frame", "layer": layer, "time": policy.iso(frame["time"]), "run": policy.iso(frame.get("run"))})

    async def _evict(self) -> None:
        async with self._cache_lock:
            await self._evict_locked()

    async def _evict_locked(self) -> None:
        now = time.time()
        feeds = []
        for (layer, source), index in self.indexes.items():
            entry = self.catalogue["layers"].get(layer)
            feed = next((f for f in entry["sources"] if f["source"] == source), None) if entry else None
            if feed is None:
                continue
            history, keep = policy.history_of(feed, self.settings["layers"].get(layer))
            active = self.feed(layer)
            feeds.append({
                "key": (layer, source), "frames": index["frames"], "history": history, "keep": keep,
                "step": policy.duration(feed["time"].get("step")) or 0.0,
                "in_use": active is not None and active["source"] == source and self._in_use(layer, feed, now),
            })
        drops: dict = {}
        for key, when, run in policy.evict(feeds, self.settings["cache_max_mb"] * 1024 * 1024, now):
            drops.setdefault(key, []).append((when, run))
        for (layer, source), items in drops.items():
            folder = cache.feed_dir(self.root, layer, source)
            if folder:
                await self.hass.async_add_executor_job(cache.drop_frames, folder, self.indexes[(layer, source)], items)

    # ── The endpoint ─────────────────────────────────────────────────────────

    def frames(self, layer: str) -> dict | None:
        """The contract's frame list of a layer."""
        feed = self.feed(layer)
        if feed is None:
            return None
        held = self._caps.get((layer, feed["source"]))
        index = self._index(layer, feed)
        out = {
            "contract": policy.CONTRACT, "layer": layer, "source": feed["source"],
            "offered": policy.offered(feed, held["data"] if held else None, time.time()),
            "frames": [policy.public_frame(f) for f in index["frames"]],
        }
        if self._st(layer)["failures"] > 0:
            # the last scheduled fetch failed: a card says UPDATE FAILED over the last picture it has
            out["failing"] = True
        return out

    async def async_frame(self, layer: str, when: float | None, width=None, peek: bool = False) -> tuple:
        """What the endpoint answers for a time (None: the newest).

        ``("frame", frame, bytes, source)``, ``("fetching", seconds)``,
        ``("none", nearest frame or None)`` or ``("disabled",)``.

        ``peek`` only looks: the newest picture the cache holds, or none. The
        layer is not marked as used and nothing is fetched, so a page that
        lists layers (the Weather page's tiles) never starts a fetch.
        """
        feed = self.feed(layer)
        if feed is None or not self._usable(layer):
            return ("disabled",)
        now = time.time()
        if peek:
            # (the picture for now: a forecast's newest one lies days ahead)
            frames = self._index(layer, feed)["frames"]
            frame = policy.choose_frame(frames, now, None) or policy.choose_frame(frames, None, None)
            folder = self._folder(layer, feed)
            if frame is None or folder is None:
                return ("none", None)
            scaled = width if width in policy.SIZES and width < feed["size"][0] else None
            data = await self.hass.async_add_executor_job(cache.read_frame, folder, frame, scaled)
            return ("none", None) if data is None else ("frame", frame, data, feed["source"])
        if not self._in_use(layer, feed, now):
            # A layer just come into use is looked at now. A request for a layer already in use
            # never moves its schedule: frames are asked for far more often than a source may be.
            self._st(layer)["next"] = min(self._st(layer)["next"], now)
        self._mark_used(layer, feed, now)
        index = self._index(layer, feed)
        frames = index["frames"]
        exact = next((f for f in frames if when is not None and f["time"] == when and not f.get("empty")), None)
        frame = exact or policy.choose_frame(frames, when, policy.max_gap_of(feed))
        if frame is None and when is not None and feed["time"]["mode"] != "latest":
            # Nothing cached near that time: fetch it if the source offers it.
            held = self._caps.get((layer, feed["source"]))
            caps = held["data"] if held else None
            if caps is None and feed["time"].get("discover") == "capabilities":
                self._ask(layer, feed, None)
                return ("fetching", RETRY_AFTER)
            target = policy.snap(feed, caps, when, now)
            if target is not None and not any(f["time"] == target for f in frames):
                # (the source offers it: 503 whether the fetch started now or must wait its turn, never 404)
                return ("fetching", RETRY_AFTER if self._ask(layer, feed, target) else RETRY_AFTER * 3)
        if frame is None and not frames and not self._st(layer)["failures"]:
            # Nothing fetched yet for a layer that has just come into use.
            self._tick()
            return ("fetching", RETRY_AFTER)
        if frame is None:
            return ("none", policy.nearest_frame(frames, when) if when is not None else None)
        folder = self._folder(layer, feed)
        native = feed["size"][0]
        scaled = width if width in policy.SIZES and width < native else None
        data = await self.hass.async_add_executor_job(cache.read_frame, folder, frame, scaled) if folder else None
        if data is None:
            if frame not in frames:  # a newer run took its place while it was read
                return ("fetching", 1)
            frames.remove(frame)  # the file has gone: the cache rebuilds
            return ("none", None)
        self._renew(layer, feed, frame, now)
        return ("frame", frame, data, feed["source"])

    async def async_legend(self, layer: str) -> tuple[bytes, str] | None:
        """A field layer's legend picture as (bytes, ext): fetched once from its source and kept, or None."""
        entry = self.catalogue["layers"].get(layer)
        request = policy.legend_request(entry or {}, DOMAIN_VERSION)
        if request is None or not self._usable(layer):
            return None
        now = time.time()
        held = await self.hass.async_add_executor_job(cache.read_legend, self.root, layer)
        if held is not None and now - held[2] < policy.LEGEND_MAX_AGE:
            return held[0], held[1]
        if self._spend(request["url"], now):
            try:
                feed = self.feed(layer)
                if feed:
                    self._count(stats.feed_key(layer, feed["source"]))
                status, headers, body = await self._send(feed if (entry or {}).get("user") else None, request, 2_000_000)
                kind, ext = policy.classify_reply(status, headers.get("content-type"), body[:600])
                if kind == "frame" and (await self.hass.async_add_executor_job(cache.inspect, body))[0]:
                    await self.hass.async_add_executor_job(cache.write_legend, self.root, layer, ext, body)
                    return body, ext
            except FetchError:
                pass
        # (an older copy is better than none)
        return (held[0], held[1]) if held is not None else None

    def _renew(self, layer: str, feed: dict, frame: dict, now: float) -> None:
        """A forecast frame ahead of now that a newer run covers: it is served as it is, and fetched again behind."""
        held = self._caps.get((layer, feed["source"]))
        if policy.newer_run(feed, held["data"] if held else None, frame, now) is not None:
            self._ask(layer, feed, frame["time"])

    def _ask(self, layer: str, feed: dict, target) -> bool:
        """Start an on-demand fetch. False when too many of the layer's are waiting already (it is asked for again)."""
        key = (layer, target)
        if key in self._pending:
            return True
        if sum(1 for held_layer, _ in self._pending if held_layer == layer) >= policy.ON_DEMAND_PENDING:
            return False
        task = self._spawn(self._on_demand(layer, feed, target))
        self._pending[key] = task
        task.add_done_callback(lambda _t: self._pending.pop(key, None))
        return True

    async def async_request(self, layer: str, when: float | None) -> dict:
        """Ask for a frame without loading it: what a display does for a time the cache lacks.

        ``{"state": "cached", "time"}`` (a frame at or before the time, within max_gap),
        ``{"state": "fetching"}`` (the source offers it: a fetch is under way, and
        ``weather_frame`` announces it), ``{"state": "none"}`` or ``{"state": "disabled"}``.
        """
        feed = self.feed(layer)
        if feed is None or not self._usable(layer):
            return {"state": "disabled"}
        now = time.time()
        if not self._in_use(layer, feed, now):
            self._st(layer)["next"] = min(self._st(layer)["next"], now)
        self._mark_used(layer, feed, now)
        frames = self._index(layer, feed)["frames"]
        frame = policy.choose_frame(frames, when, policy.max_gap_of(feed))
        if frame is not None:
            self._renew(layer, feed, frame, now)
            # A forecast has a picture for every step: with a nearer one offered, that is fetched too.
            held = self._caps.get((layer, feed["source"]))
            target = policy.nearer_hour(feed, held["data"] if held else None, frames, frame, when, now)
            if target is not None and self._ask(layer, feed, target):
                return {"state": "fetching"}
            return {"state": "cached", "time": policy.iso(frame["time"])}
        if not frames and not self._st(layer)["failures"]:
            self._tick()
        if when is None or feed["time"]["mode"] == "latest":
            return {"state": "fetching" if not self._st(layer)["failures"] else "none"}
        held = self._caps.get((layer, feed["source"]))
        caps = held["data"] if held else None
        if caps is None and feed["time"].get("discover") == "capabilities":
            self._ask(layer, feed, None)
            return {"state": "fetching"}
        target = policy.snap(feed, caps, when, now)
        if target is None:
            return {"state": "none"}
        self._ask(layer, feed, target)
        return {"state": "fetching"}

    async def _on_demand(self, layer: str, feed: dict, target) -> None:
        state = self._st(layer)
        mark = self._count(stats.feed_key(layer, feed["source"]))
        try:
            async with self._slots:
                caps = await self._capabilities(layer, feed)
                if caps == "wait" or target is None:
                    return
                outcome = await self._fetch_frame(layer, feed, target, caps)
        except FetchError as err:
            outcome = policy.redact(err, self._keys())
        if outcome not in (None, "wait"):
            stats.add_feed(self.stats, mark["key"], time.time(), failed=1)
        if outcome not in (None, "wait"):
            state.update(error=policy.redact(outcome, self._keys()), error_at=time.time())

    # ── Status and administration ────────────────────────────────────────────

    def status(self, admin: bool = True) -> dict:
        """Per layer: last fetch, next fetch, bytes cached, last error. Never a key.

        Only an administrator reads why a user layer failed: the text can name its host.
        """
        now = time.time()
        layers = {}
        total = 0
        for (_layer, _source), index in self.indexes.items():
            total += sum(f.get("bytes", 0) for f in index["frames"])
        for layer in self.catalogue["layers"]:
            feed = self.feed(layer)
            state = self._st(layer)
            index = self._index(layer, feed) if feed else cache.empty_index()
            usable = self._usable(layer)
            using = bool(feed) and usable and self._in_use(layer, feed, now)
            layers[layer] = {
                **policy.layer_state(self.catalogue, self.settings, layer),
                "in_use": using,
                "last_fetch": policy.iso(state["last_fetch"]),
                "next_fetch": policy.iso(max(state["next"], now)) if using else None,
                "frames": len(index["frames"]),
                "newest": policy.iso(index["frames"][-1]["time"]) if index["frames"] else None,
                "bytes": sum(f.get("bytes", 0) for f in index["frames"]),
                "error": HIDDEN_ERROR if state["error"] and not admin and feed and feed.get("user") else state["error"],
                "error_at": policy.iso(state["error_at"]),
            }
        return {"contract": policy.CONTRACT, "layers": layers, "bytes": total, "cache_max_mb": self.settings["cache_max_mb"]}

    async def async_set(self, changes) -> str | None:
        """Merge settings; a layer switched off loses its frames, and the schedule looks again."""
        before = {lid: e.get("enabled") for lid, e in self.settings["layers"].items()}
        local = self.settings["allow_local_sources"]
        spoken = {fid: self._area_params(fid, feed) for fid, feed in self.feeds.items() if feed.get("language_param")}
        areas_on = {fid: self._area_refresh(fid, feed) for fid, feed in self.feeds.items() if self.area_enabled(fid)}
        had = {key: json.dumps((self.settings["user"]["layers"].get(key[1]) or {}).get("fetch"), sort_keys=True) for key in self.indexes if key[1].startswith(policy.USER_PREFIX)}
        error = await self.store.async_merge(changes)
        if error:
            return error
        self.catalogue = policy.effective_catalogue(self.base, self.settings)
        if local != self.settings["allow_local_sources"] and self._guarded is not None:
            # Connections made under the old answer are not kept: every address is resolved, and judged, again.
            await self._guarded.close()
            self._guarded = None
        for (lid, source), fetch in had.items():
            # A user layer that was removed, or now fetches something else, keeps none of its old frames.
            if json.dumps((self.settings["user"]["layers"].get(source) or {}).get("fetch"), sort_keys=True) != fetch:
                await self._clear_feed(lid, source, forget=source not in self.settings["user"]["layers"])
        if isinstance(changes, dict) and ("resume" in changes or "user_layers" in changes):
            # A layer resumed or changed starts its day of failures again.
            for state in self._state.values():
                state.update(failing_since=None, failures=0)
        for lid, entry in self.settings["layers"].items():
            if before.get(lid) and not entry.get("enabled"):
                await self.async_clear(lid)
            self._st(lid)["next"] = 0.0
        # An area feed that is gone or switched off keeps nothing; one switched on is looked at now.
        for fid in list(self._area_state):
            if fid not in self.feeds or not self.area_enabled(fid):
                self._area_state.pop(fid, None)
                await self.hass.async_add_executor_job(_write_areas, self.root, fid, None)
        # One checked more often from now on does not wait out its old, longer time first.
        for fid, feed in self.feeds.items():
            if not self.area_enabled(fid):
                continue
            state, refresh = self._ast(fid), self._area_refresh(fid, feed)
            if fid not in areas_on and feed.get("user"):
                # (one of the user's own is checked once as it is added, with no display showing it:
                # whether the address gives outlines is what whoever added it wants to know)
                self._area_used[fid] = max(self._area_used.get(fid, 0.0), time.time() - AREA_USE + ADDED_USE)
            if fid not in areas_on or (fid in spoken and spoken[fid] != self._area_params(fid, feed)):
                state["next"] = min(state["next"], time.time())
            elif refresh < areas_on[fid]:
                state["next"] = min(state["next"], time.time() + refresh)
        self._watch_entities()
        await self._evict()
        # Open pages read the catalogue again: what is enabled, and from which source, may have changed.
        self.hass.bus.async_fire(EVENT, {"action": "weather_settings"})
        return None

    async def _clear_feed(self, layer: str, source: str, forget: bool = False) -> None:
        folder = cache.feed_dir(self.root, layer, source)
        async with self._cache_lock:
            if folder and forget:
                # (a layer that is gone leaves no folder behind)
                await self.hass.async_add_executor_job(cache.remove_folder, self.root, layer, source)
            elif folder:
                await self.hass.async_add_executor_job(cache.clear, folder)
            if forget:
                self.indexes.pop((layer, source), None)
            else:
                self.indexes[(layer, source)] = cache.empty_index()
        self._caps.pop((layer, source), None)

    def _known_feeds(self) -> set:
        """Every (layer, source) the catalogue has, the user's own layers counted in whether they are allowed or not."""
        known = policy.effective_catalogue(self.base, {**self.settings, "allow_user_layers": True})
        return {(lid, feed["source"]) for lid, layer in known["layers"].items() for feed in layer["sources"]}

    async def async_stats(self) -> dict:
        """What the Weather page shows under Use: the counters, each feed's cache now and what it needs
        when full, the limits, and the folders that belong to no feed any more. Administrators only."""
        now = time.time()
        known = policy.effective_catalogue(self.base, {**self.settings, "allow_user_layers": True})
        held = []
        for (lid, source), index in sorted(self.indexes.items()):
            layer = known["layers"].get(lid)
            feed = next((f for f in layer["sources"] if f["source"] == source), None) if layer else None
            if feed is None:
                continue
            sizes = [f.get("bytes", 0) for f in index["frames"] if f.get("bytes")]
            caps = self._caps.get((lid, source))
            times = policy.offered_times(feed, caps["data"], now) if caps and feed["time"]["mode"] == "forecast" else None
            needed = policy.frames_needed(feed, self.settings["layers"].get(lid), sum(1 for t in times if t > now) if times else None)
            using = self.feed(lid)
            held.append({
                "layer": lid, "source": source, "in_use": bool(using and using["source"] == source),
                "frames": len(index["frames"]), "bytes": sum(f.get("bytes", 0) for f in index["frames"]),
                # (what it needs when full: its pictures' own average size, once it has some)
                "needs_frames": needed, "needs_bytes": int(needed * sum(sizes) / len(sizes)) if sizes else None,
            })
        if now - self._left_over[0] > LEFT_OVER_EVERY or not self._stats_watchers:
            self._left_over = (now, await self.hass.async_add_executor_job(cache.left_over, self.root, self._known_feeds()))
        left = self._left_over[1]
        return {
            "contract": policy.CONTRACT, "now": policy.iso(now), "limits": policy.limits(self.settings, self.base.get("limits")),
            **stats.public(stats.roll(self.stats, now), now), "cache": held, "left_over": left,
            "host_sources": dict(self._host_sources),
        }

    async def async_delete_left_over(self, layer: str, source: str) -> bool:
        """Delete a folder that belongs to no feed any more. False for any other folder."""
        if (layer, source) in self._known_feeds():
            return False
        gone = await self.hass.async_add_executor_job(cache.remove_folder, self.root, layer, source)
        if gone:
            self.indexes.pop((layer, source), None)
            self._left_over = (0.0, [])
            self._stats_changed()
        return gone

    async def async_clear(self, layer: str | None = None, source: str | None = None) -> None:
        """Delete the cached frames of one layer (every source of it, or the one named), or of all."""
        for (lid, held_source), index in list(self.indexes.items()):
            if layer is not None and lid != layer:
                continue
            if source is not None and held_source != source:
                continue
            folder = cache.feed_dir(self.root, lid, held_source)
            async with self._cache_lock:
                if folder:
                    await self.hass.async_add_executor_job(cache.clear, folder)
                self.indexes[(lid, held_source)] = cache.empty_index()
            self._caps.pop((lid, held_source), None)
            self._stats_changed()
            self.hass.bus.async_fire(EVENT, {"action": "weather_frame", "layer": lid, "time": None, "run": None})

    @callback
    def refresh(self, layer: str | None = None) -> list:
        """Fetch one layer, or every layer in use, now. Returns the layers started."""
        now = time.time()
        started = []
        for lid in self.catalogue["layers"]:
            if layer is not None and lid != layer:
                continue
            feed = self.feed(lid)
            if feed is None or not self._usable(lid) or lid in self._busy:
                continue
            if layer is None and not self._in_use(lid, feed, now):
                continue
            self._busy.add(lid)
            self._spawn(self._check(lid, feed, force=True))
            started.append(lid)
        return started


def _write_index_quietly(folder: str, index: dict) -> None:
    try:
        cache.write_index(folder, index)
    except OSError:
        pass


def manager_of(hass: HomeAssistant) -> WeatherManager | None:
    """The running manager, or None while the integration is not set up."""
    return hass.data.get(DATA)
