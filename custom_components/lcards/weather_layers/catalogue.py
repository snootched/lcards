"""Weather layers: loading the catalogue.

``catalogue.json`` beside this file is the only place a feed URL is written
(contract: doc/development/weather-contract.md). It is read once at start, in
an executor job, and checked entry by entry (policy.read_catalogue): a bad
entry is logged and left out, the rest still load.

A development catalogue may sit in the Home Assistant config folder as
``lcards_weather_dev.json``, in the same format. Its sources and layers are
added to the shipped ones (a layer of the same id replaces it). It exists for
the test suite, which must never contact a real provider and so points layers
at a local fixture server; whoever can write that file can already change any
other part of the configuration.

It may also name ``limits``: ``requests_per_day`` and ``alert_checks_per_day``
to one host, in place of the integration's own (policy.dev_limits). A
development Home Assistant is restarted and tested all day and spends them.
"""
from __future__ import annotations

import json
import logging
import os

from . import policy

_LOGGER = logging.getLogger(__name__)

FILE = os.path.join(os.path.dirname(__file__), "catalogue.json")
DEV_FILE = "lcards_weather_dev.json"


def _read(path: str):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def load(config_dir: str | None = None) -> dict:
    """The checked catalogue (blocking: call in an executor job)."""
    try:
        doc = _read(FILE)
    except (OSError, ValueError) as err:
        _LOGGER.error("LCARdS: the weather catalogue could not be read (%s)", err)
        doc = {}
    limits: dict = {}
    if config_dir:
        dev = os.path.join(config_dir, DEV_FILE)
        if os.path.exists(dev):
            try:
                extra = _read(dev)
                doc = {**doc, "sources": {**doc.get("sources", {}), **extra.get("sources", {})}, "layers": {**doc.get("layers", {}), **extra.get("layers", {})},
                       "areas": {**doc.get("areas", {}), **extra.get("areas", {})}}
                limits = policy.dev_limits(extra.get("limits"))
                _LOGGER.warning("LCARdS: weather layers from %s are loaded (a development catalogue)", DEV_FILE)
            except (OSError, ValueError, AttributeError) as err:
                _LOGGER.warning("LCARdS: %s could not be read (%s)", DEV_FILE, err)
    catalogue, problems = policy.read_catalogue(doc)
    for problem in problems:
        _LOGGER.warning("LCARdS: weather catalogue: %s (left out)", problem)
    return {**catalogue, "limits": limits} if limits else catalogue
