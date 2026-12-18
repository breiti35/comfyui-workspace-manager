"""Civitai's list of base models for the filter in "Discover".

Civitai's /api/v1/enums sends no CORS header, so the browser may not read it.
The server fetches it instead. The address is fixed: both civitai.com and
civitai.red answer with the same list.
"""

import asyncio
import json
import logging
import urllib.request

import server
from aiohttp import web

_ENUMS_URL = "https://civitai.com/api/v1/enums"


def _fetch_base_models():
    req = urllib.request.Request(_ENUMS_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=15) as response:
        data = json.load(response)
    names = data.get("ActiveBaseModel") or data.get("BaseModel") or []
    return [n for n in names if isinstance(n, str)]


@server.PromptServer.instance.routes.get("/model_manager/civitai_base_models")
async def civitai_base_models(request):
    try:
        return web.json_response(await asyncio.to_thread(_fetch_base_models))
    except Exception as e:
        logging.warning(f"Could not fetch Civitai base models: {e}")
        # The frontend falls back to its built-in list.
        return web.json_response([], status=502)
