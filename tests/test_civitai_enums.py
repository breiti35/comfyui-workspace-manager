"""Basismodell-Liste von Civitai: laeuft ueber den Server, weil Civitai bei
/api/v1/enums keine CORS-Freigabe schickt (kein Netzzugriff im Test)."""

import asyncio
import io
import json

from service.model_manager import civitai_enums


def _route(monkeypatch, antwort):
    def urlopen(req, timeout=None):
        if isinstance(antwort, Exception):
            raise antwort
        return io.BytesIO(json.dumps(antwort).encode())

    monkeypatch.setattr(civitai_enums.urllib.request, "urlopen", urlopen)
    resp = asyncio.run(civitai_enums.civitai_base_models(None))
    return resp.status, json.loads(resp.text)


def test_liefert_nur_aktive_namen(monkeypatch):
    daten = {"ActiveBaseModel": ["Krea 2 Turbo", 7, "Flux.3"], "BaseModel": ["alt"]}
    assert _route(monkeypatch, daten) == (200, ["Krea 2 Turbo", "Flux.3"])


def test_netzfehler_und_unsinn_sind_502(monkeypatch):
    assert _route(monkeypatch, OSError("weg")) == (502, [])
    assert _route(monkeypatch, ["keine", "enums"]) == (502, [])
