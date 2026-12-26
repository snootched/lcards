/**
 * The console store's first load (custom_components/lcards/console.py): every command waits for
 * the file, however many arrive while it is read. The module runs in python3 on stand-ins for
 * the few Home Assistant names it imports; its rules are tested in console-rules.test.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../custom_components/', import.meta.url));
const skip = spawnSync('python3', ['--version']).status !== 0 && 'python3 not available';

const STUBS = `
import asyncio, importlib.util, json, logging, sys, types
sys.dont_write_bytecode = True
logging.disable(logging.CRITICAL)

def module(name, **names):
    m = types.ModuleType(name)
    m.__dict__.update(names)
    sys.modules[name] = m
    return m

class Store:
    """A file that takes a moment to read; what is saved is kept in \`saved\`."""
    data, fail, reads, saved = None, False, 0, []
    def __init__(self, hass, version, key):
        pass
    async def async_load(self):
        Store.reads += 1
        await asyncio.sleep(0.05)
        if Store.fail:
            raise ValueError("not JSON")
        return json.loads(json.dumps(Store.data))
    def async_delay_save(self, make, delay):
        Store.saved.append(json.loads(json.dumps(make())))

same = lambda f: f
any_schema = lambda *a, **k: str
module("probatio", All=any_schema, Any=any_schema, Length=any_schema, Required=lambda k, **o: k, Optional=lambda k, **o: k)
ws = module("homeassistant.components.websocket_api", websocket_command=lambda schema: same, async_response=same, ActiveConnection=object, event_message=lambda i, p: {"id": i, "event": p})
module("homeassistant")
module("homeassistant.components", websocket_api=ws)
module("homeassistant.core", HomeAssistant=object, callback=same)
module("homeassistant.helpers")
module("homeassistant.helpers.storage", Store=Store)
pkg = module("lcards_under_test")
pkg.__path__ = [sys.argv[1] + "lcards"]
module("lcards_under_test.const", DOMAIN="lcards")
spec = importlib.util.spec_from_file_location("lcards_under_test.console", sys.argv[1] + "lcards/console.py")
console = importlib.util.module_from_spec(spec)
sys.modules["lcards_under_test.console"] = console
spec.loader.exec_module(console)

class Hass:
    def __init__(self):
        self.data = {}
    def async_create_task(self, coro, name=None, eager_start=True):
        return asyncio.ensure_future(coro)
    async_create_background_task = async_create_task

class Connection:
    def __init__(self):
        self.user = types.SimpleNamespace(id="user1", is_admin=True)
        self.subscriptions, self.sent = {}, []
    def send_result(self, i, result=None):
        self.sent.append(["result", i, result])
    def send_error(self, i, code, text):
        self.sent.append(["error", i, code])
    def send_message(self, m):
        self.sent.append(["event", m["id"], m["event"]])

Store.data = {"declarations": {"house": {"scope": "shared", "keys": {"field": {"type": "string", "default": "clouds", "saved": True}}}},
              "values": {"shared": {"house": {"field": "wind"}}, "device": {"dev1": {"weather": {"layer.clouds.on": False}}}, "user": {}}}
hass, conn = Hass(), Connection()
`;

function run(body) {
    const indented = body.split('\n').map((l) => `    ${l}`).join('\n');
    const r = spawnSync('python3', ['-c', `${STUBS}\nasync def main():\n${indented}\nprint(json.dumps(asyncio.run(main())))`, ROOT], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
}

test('commands that arrive while the store is read all wait for it', { skip }, () => {
    const out = run(`await asyncio.gather(
    console.ws_console_get(hass, conn, {"id": 1, "console": "weather", "device_id": "dev1"}),
    console.ws_console_get(hass, conn, {"id": 2, "console": "weather", "device_id": "dev1"}),
    console.ws_console_subscribe(hass, conn, {"id": 3, "console": "house", "device_id": "dev1"}))
return [conn.sent, Store.reads]`);
    const [sent, reads] = out;
    assert.equal(reads, 1, 'the file is read once');
    for (const id of [1, 2]) assert.deepEqual(sent.find((m) => m[1] === id)[2].values, { 'layer.clouds.on': false }, `command ${id}`);
    const snapshot = sent.find((m) => m[0] === 'event')[2];
    assert.deepEqual([snapshot.scope, snapshot.values], ['shared', { field: 'wind' }], 'a shared console is known to be shared');
});

test('a write during the load lands on what the file held, and is not lost', { skip }, () => {
    const out = run(`await asyncio.gather(
    console.ws_console_get(hass, conn, {"id": 1, "console": "weather", "device_id": "dev1"}),
    console.ws_console_set(hass, conn, {"id": 2, "console": "weather", "device_id": "dev1", "values": {"field": "rain"}}),
    console.async_action_set(hass, "house", {"field": "snow"}, [], []))
await console.ws_console_get(hass, conn, {"id": 3, "console": "weather", "device_id": "dev1"})
return [conn.sent[-1][2]["values"], Store.saved[-1]["values"]]`);
    assert.deepEqual(out[0], { 'layer.clouds.on': false, field: 'rain' });
    assert.deepEqual(out[1], { shared: { house: { field: 'snow' } }, device: { dev1: { weather: { 'layer.clouds.on': false, field: 'rain' } } }, user: {} });
});

test('a first caller that gives up does not take the load with it', { skip }, () => {
    const out = run(`first = asyncio.ensure_future(console.async_manager(hass))
await asyncio.sleep(0.01)
second = asyncio.ensure_future(console.async_manager(hass))
await asyncio.sleep(0.01)
first.cancel()
manager = await second
return [first.cancelled() or first.done(), manager.store["values"]["device"], Store.reads]`);
    assert.deepEqual(out, [true, { dev1: { weather: { 'layer.clouds.on': false } } }, 1]);
});

test('a store that does not read starts empty, and every command still answers', { skip }, () => {
    const out = run(`Store.fail = True
await asyncio.gather(*[console.ws_console_get(hass, conn, {"id": i, "console": "weather", "device_id": "dev1"}) for i in (1, 2)])
return [[m[0], m[2]["values"]] for m in conn.sent]`);
    assert.deepEqual(out, [['result', {}], ['result', {}]]);
});
