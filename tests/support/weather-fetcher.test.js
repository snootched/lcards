/**
 * The guarded fetch of user weather layers (custom_components/lcards/weather_layers/fetcher.py),
 * run in python3 against a server on this machine: redirects are followed one hop at a
 * time and each hop is judged like the first address, a key header stays with its host,
 * a reply over the size limit is refused, and the resolver refuses a name that resolves
 * to a local address. Needs aiohttp in python3 (Home Assistant has it; CI does not, and
 * skips). Nothing here leaves the machine.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PKG = fileURLToPath(new URL('../../custom_components/lcards/', import.meta.url));
const has = spawnSync('python3', ['-c', 'import aiohttp']).status === 0;
const skip = !has && 'python3 has no aiohttp';

const SCRIPT = `
import asyncio, json, sys
sys.dont_write_bytecode = True
sys.path.insert(0, sys.argv[1])
from aiohttp import web
from weather_layers import fetcher, policy

async def main():
    port = {}
    async def ok(request): return web.Response(body=b"PICTURE", content_type="image/png")
    async def hop(request): raise web.HTTPFound("/ok")
    async def loop(request): raise web.HTTPFound("/loop")
    async def out(request): raise web.HTTPFound("ftp://127.0.0.1/x")
    async def other(request): raise web.HTTPFound(f"http://localhost:{port['n']}/echo")
    async def same(request): raise web.HTTPFound("/echo")
    async def echo(request): return web.json_response({"key": request.headers.get("X-Key"), "query": dict(request.query)})
    async def big(request): return web.Response(body=b"x" * 5000)
    app = web.Application()
    for path, handler in (("/ok", ok), ("/hop", hop), ("/loop", loop), ("/out", out), ("/other", other), ("/same", same), ("/echo", echo), ("/big", big)):
        app.router.add_get(path, handler)
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "127.0.0.1", 0)
    await site.start()
    port["n"] = site._server.sockets[0].getsockname()[1]
    base = f"http://127.0.0.1:{port['n']}"
    allow = {"local": True}
    session = fetcher.guarded_session(lambda: allow["local"])
    result = {}
    async def get(path, local=True, limit=1000, **more):
        request = {"url": path if "://" in path else base + path, "params": more.get("params"), "headers": {"User-Agent": "test", **more.get("headers", {})}}
        try:
            status, headers, body = await fetcher.async_get_guarded(session, request, local, limit, more.get("secret", ()))
            return [status, body.decode("utf-8", "replace")]
        except fetcher.FetchError as err:
            return ["error", str(err)]
    try:
        result["refused"] = await get("/ok", local=False)
        result["ok"] = await get("/ok")
        result["hop"] = await get("/hop")
        result["loop"] = await get("/loop")
        result["out"] = await get("/out")
        result["big"] = await get("/big")
        result["other"] = await get("/other", headers={"X-Key": "SECRET"}, secret=("X-Key",), params={"apikey": "Q"})
        result["same"] = await get("/same", headers={"X-Key": "SECRET"}, secret=("X-Key",))
        resolver = fetcher.GuardedResolver(lambda: allow["local"])
        result["resolve_local"] = len(await resolver.resolve("localhost", 80)) > 0
        allow["local"] = False
        try:
            await resolver.resolve("localhost", 80)
            result["resolve_guarded"] = "resolved"
        except OSError as err:
            result["resolve_guarded"] = str(err)
        await resolver.close()
        # a new session's resolver refuses the name even when the address as written would pass
        # (the manager starts a new session when the switch changes: a pooled connection is not resolved again)
        await session.close()
        session = fetcher.guarded_session(lambda: allow["local"])
        result["by_name"] = await get(f"http://localhost:{port['n']}/ok", local=True)
    finally:
        await session.close()
        await runner.cleanup()
    print(json.dumps(result))

asyncio.run(main())
`;

test('a user layer is fetched through the guard: every hop checked, a key kept to its host, size limited', { skip }, () => {
    const r = spawnSync('python3', ['-c', SCRIPT, PKG], { encoding: 'utf8', timeout: 60_000 });
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout.trim().split('\n').pop());
    assert.deepEqual(out.refused[0], 'error');
    assert.match(out.refused[1], /https/, 'without Allow local sources a plain http or local address is never asked');
    assert.deepEqual(out.ok, [200, 'PICTURE']);
    assert.deepEqual(out.hop, [200, 'PICTURE'], 'a redirect on the same host is followed');
    assert.match(out.loop[1], /too many redirects/);
    assert.match(out.out[1], /redirected to an address that is refused/);
    assert.match(out.big[1], /larger than/);
    // across hosts the key header is dropped, and a key in the query was only ever on the first address
    assert.deepEqual(JSON.parse(out.other[1]), { key: null, query: {} });
    assert.deepEqual(JSON.parse(out.same[1]), { key: 'SECRET', query: {} });
    assert.equal(out.resolve_local, true);
    assert.match(out.resolve_guarded, /localhost is on the local network/);
    assert.match(out.by_name[1], /local network/, 'the connection itself refuses a name that resolves locally');
});
