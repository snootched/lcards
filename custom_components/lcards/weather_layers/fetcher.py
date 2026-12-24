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

import aiohttp

from . import policy

_LOGGER = logging.getLogger(__name__)

TIMEOUT = aiohttp.ClientTimeout(total=30)


class FetchError(Exception):
    """A request that got no usable reply (the text is safe to store once keys are taken out)."""


async def async_get(session: aiohttp.ClientSession, request: dict, limit: int = policy.MAX_BYTES) -> tuple[int, dict, bytes]:
    """Send one GET; returns (status, headers, body). The body is read up to ``limit`` bytes, more is an error."""
    try:
        async with session.get(request["url"], params=request.get("params") or None, headers=request["headers"], timeout=TIMEOUT) as reply:
            body = bytearray()
            async for chunk in reply.content.iter_chunked(256 * 1024):
                body.extend(chunk)
                if len(body) > limit:
                    raise FetchError(f"the reply is larger than {limit // (1024 * 1024)} MB")
            return reply.status, {k.lower(): v for k, v in reply.headers.items()}, bytes(body)
    except asyncio.TimeoutError as err:
        raise FetchError("the source did not answer in 30 seconds") from err
    except aiohttp.ClientError as err:
        raise FetchError(f"{type(err).__name__}: {err}") from err
