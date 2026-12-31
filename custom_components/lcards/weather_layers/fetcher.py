"""Weather layers: the HTTP requests.

One function, used for frames, capabilities documents and time files alike.
What to ask for, and what a reply means, is decided in policy.py; this module
only sends a request it was handed and returns the reply, so a node test can
assert on every request the integration builds without a network.

Home Assistant's shared client session is used (one connection pool for the
whole instance). Its default ``User-Agent`` names Home Assistant, so every
request carries its own from the request it was handed.
"""
from __future__ import annotations

import asyncio
import logging
import socket

import aiohttp
from aiohttp.abc import AbstractResolver

from . import policy

_LOGGER = logging.getLogger(__name__)

TIMEOUT = aiohttp.ClientTimeout(total=30)


class FetchError(Exception):
    """A request that got no usable reply (the text is safe to store once keys are taken out)."""


class TooLarge(FetchError):
    """The reply is larger than the caller allows: asking again gives the same."""


async def _read(reply, limit: int) -> bytes:
    body = bytearray()
    async for chunk in reply.content.iter_chunked(256 * 1024):
        body.extend(chunk)
        if len(body) > limit:
            # (rounded, not cut: a limit of 2,000,000 bytes is 2 MB, not 1)
            raise TooLarge(f"the reply is larger than {max(1, round(limit / (1024 * 1024)))} MB")
    return bytes(body)


async def async_get(session: aiohttp.ClientSession, request: dict, limit: int = policy.MAX_BYTES) -> tuple[int, dict, bytes]:
    """Send one GET; returns (status, headers, body). The body is read up to ``limit`` bytes, more is an error."""
    try:
        async with session.get(request["url"], params=request.get("params") or None, headers=request["headers"], timeout=TIMEOUT) as reply:
            return reply.status, {k.lower(): v for k, v in reply.headers.items()}, await _read(reply, limit)
    except asyncio.TimeoutError as err:
        raise FetchError("the source did not answer in 30 seconds") from err
    except aiohttp.ClientError as err:
        raise FetchError(f"{type(err).__name__}: {err}") from err


# ── User layers: a guarded session ───────────────────────────────────────────
#
# A user layer's address is fetched from the server on a schedule, so it must
# not be a way to reach into the local network. policy.url_problem judges the
# address as written; the resolver below judges the address the connection is
# actually made to (a public name can resolve to a private address, and can
# change between a check and the connection); and redirects are followed here
# one hop at a time, each hop judged like the first. Home Assistant's shared
# session blocks redirects to loopback only.

class GuardedResolver(AbstractResolver):
    """Resolve a host, and refuse it when any of its addresses is not public."""

    def __init__(self, allow_local) -> None:
        self._inner = aiohttp.DefaultResolver()
        self._allow_local = allow_local

    async def resolve(self, host: str, port: int = 0, family: int = socket.AF_INET) -> list:
        found = await self._inner.resolve(host, port, family)
        if not self._allow_local() and any(policy.address_is_local(item["host"]) for item in found):
            raise OSError(f"{host} is on the local network")
        return found

    async def close(self) -> None:
        await self._inner.close()


def guarded_session(allow_local) -> aiohttp.ClientSession:
    """A session for user layers: its own connections, no cookies, every address checked as it is resolved.

    ``allow_local`` is called per connection (the administrator's "Allow local sources" switch).
    """
    connector = aiohttp.TCPConnector(resolver=GuardedResolver(allow_local), limit=8, limit_per_host=4, ttl_dns_cache=60)
    return aiohttp.ClientSession(connector=connector, cookie_jar=aiohttp.DummyCookieJar(), trust_env=False)


async def async_get_guarded(session: aiohttp.ClientSession, request: dict, allow_local: bool, limit: int = policy.MAX_BYTES, secret_headers=()) -> tuple[int, dict, bytes]:
    """Like ``async_get`` for a user layer: the address and every redirect hop are checked, and a key header stays with its host."""
    url = request["url"]
    params = request.get("params") or None
    headers = dict(request["headers"])
    problem = policy.url_problem(url, allow_local)
    if problem:
        raise FetchError(problem)
    try:
        for hop in range(policy.MAX_REDIRECTS + 1):
            async with session.get(url, params=params, headers=headers, timeout=TIMEOUT, allow_redirects=False) as reply:
                if reply.status in (301, 302, 303, 307, 308):
                    target, problem = policy.next_hop(str(reply.url), reply.headers.get("Location"), hop, allow_local)
                    if target is None:
                        raise FetchError(problem)
                    if not policy.same_host(url, target):
                        for name in secret_headers:
                            headers.pop(name, None)
                    url, params = target, None
                    continue
                return reply.status, {k.lower(): v for k, v in reply.headers.items()}, await _read(reply, limit)
        raise FetchError("too many redirects")
    except asyncio.TimeoutError as err:
        raise FetchError("the source did not answer in 30 seconds") from err
    except aiohttp.ClientError as err:
        # (the resolver's refusal arrives wrapped in a connection error: its own words say why)
        cause = getattr(err, "os_error", None) or err.__cause__
        if cause is not None and "local network" in str(cause):
            raise FetchError(str(cause)) from err
        raise FetchError(f"{type(err).__name__}: {err}") from err
