/**
 * The weather cache with two layers checked at once (policy.MAX_CONCURRENT): each check
 * stores its frame and then drops old frames of every feed, in executor threads. Two of
 * them dropped the same frame ("list.remove(x): x not in list", 2026-12-31) and the layer
 * was shown as failed although its new frame was stored.
 *
 * Runs the real WeatherManager in python3 with the few Home Assistant names it imports
 * replaced: no Home Assistant and no provider is needed.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PKG = fileURLToPath(new URL('../../custom_components/lcards', import.meta.url));
const skip = spawnSync('python3', ['--version']).status !== 0 && 'python3 not available';

const SETUP = `
import asyncio, os, sys, tempfile, time, types
def module(name, **names):
    mod = types.ModuleType(name)
    mod.__path__ = []
    mod.__dict__.update(names)
    sys.modules[name] = mod
    return mod
nothing = lambda *a, **k: None
module("homeassistant")
module("homeassistant.core", HomeAssistant=object, callback=lambda f: f)
module("homeassistant.helpers")
module("homeassistant.helpers.aiohttp_client", async_get_clientsession=nothing)
module("homeassistant.helpers.event", async_track_state_change_event=nothing, async_track_time_interval=nothing)
module("homeassistant.helpers.storage", Store=lambda *a, **k: None)
module("lcards.weather_layers.fetcher", FetchError=type("FetchError", (Exception,), {}), async_get=nothing, async_get_guarded=nothing, guarded_session=nothing)
sys.modules["lcards"] = types.ModuleType("lcards")
sys.modules["lcards"].__path__ = [sys.argv[1]]
module("lcards.const", DOMAIN="lcards", DOMAIN_VERSION="0")
from lcards.weather_layers import cache, policy
from lcards.weather_layers.manager import WeatherManager

class Manager(WeatherManager):
    settings = {"layers": {}, "cache_max_mb": 500}

class Hass:
    def __init__(self):
        self.bus = types.SimpleNamespace(async_fire=nothing)
    def async_add_executor_job(self, job, *args):
        return asyncio.get_running_loop().run_in_executor(None, job, *args)

# deleting a file takes a moment, so that two threads really overlap
remove_files = cache._remove_files
def slow_remove(folder, frame):
    time.sleep(0.02)
    remove_files(folder, frame)
cache._remove_files = slow_remove

KEY = ("clouds", "one")
def frame(at):
    return policy.frame_record(float(at), None, "observed", float(at), 3, "png")

def manager(root, times):
    m = Manager(Hass(), {"layers": {}, "sources": {}}, root)
    folder = cache.feed_dir(root, *KEY)
    os.makedirs(folder, exist_ok=True)
    m.indexes[KEY] = cache.empty_index()
    for at in times:
        cache.store_frame(folder, m.indexes[KEY], frame(at), b"png")
    feed = {"source": "one", "time": {"mode": "dated", "step": "PT1H"}}
    m.catalogue = {"layers": {"clouds": {"sources": [feed]}}, "sources": {}}
    m.feed = lambda layer: feed
    m._in_use = lambda *a: False
    m._stats_changed = nothing
    policy.history_of = lambda *a: (0, 0)
    # the rule that picks what goes is not what is tested: everything but the newest frame
    policy.evict = lambda feeds, limit, now: [(f["key"], x["time"], x.get("run")) for f in feeds for x in list(f["frames"])[:-1]]
    return m, folder, feed
`;

/** @param {string} body */
function py(body) {
    const r = spawnSync('python3', ['-c', `${SETUP}\n${body}`, PKG], { encoding: 'utf8', timeout: 30_000 });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}

test('two evictions at once drop each old frame once', { skip }, () => {
    const out = py(`
import json
async def main():
    with tempfile.TemporaryDirectory() as root:
        m, folder, feed = manager(root, range(1000, 1008))
        done = await asyncio.gather(m._evict(), m._evict(), return_exceptions=True)
        print(json.dumps({"errors": [repr(e) for e in done if e], "kept": [f["time"] for f in m.indexes[KEY]["frames"]], "files": len([n for n in os.listdir(folder) if n.endswith(".png")])}))
asyncio.run(main())`);
    assert.deepEqual(out, { errors: [], kept: [1007], files: 1 });
});

test('frames stored at once are all in the index, and the files are the ones it names', { skip }, () => {
    const out = py(`
import json
async def main():
    with tempfile.TemporaryDirectory() as root:
        m, folder, feed = manager(root, range(1000, 1004))
        done = await asyncio.gather(*[m._store("clouds", feed, frame(2000 + i), b"png") for i in range(3)], return_exceptions=True)
        print(json.dumps({"errors": [repr(e) for e in done if e], "kept": [f["time"] for f in m.indexes[KEY]["frames"]], "files": len([n for n in os.listdir(folder) if n.endswith(".png")])}))
asyncio.run(main())`);
    assert.deepEqual(out, { errors: [], kept: [2002], files: 1 });
});

test('clearing a layer while a frame is stored leaves no file the index does not name', { skip }, () => {
    const out = py(`
import json
async def main():
    with tempfile.TemporaryDirectory() as root:
        m, folder, feed = manager(root, range(1000, 1003))
        write = cache._write_atomic
        def slow_write(path, data):
            time.sleep(0.02)
            write(path, data)
        cache._write_atomic = slow_write
        done = await asyncio.gather(m._store("clouds", feed, frame(3000), b"png"), m.async_clear("clouds"), return_exceptions=True)
        print(json.dumps({"errors": [repr(e) for e in done if e], "kept": len(m.indexes[KEY]["frames"]), "files": len([n for n in os.listdir(folder) if n.endswith(".png")])}))
asyncio.run(main())`);
    assert.deepEqual(out.errors, []);
    assert.equal(out.files, out.kept);
});
