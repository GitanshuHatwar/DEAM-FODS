# Tests deployment configuration, CORS origin parsing, SSE keepalive heartbeats, and Gemini fallback behavior.
"""Unit tests for Render deployment readiness (config, CORS, health, SSE heartbeats, Gemini fallback)."""
import asyncio
import importlib
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.services import events


def _import_config_with_env(monkeypatch, **env_overrides):
    monkeypatch.setenv("SUPABASE_URL", env_overrides.get("SUPABASE_URL", "https://example.supabase.co"))
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", env_overrides.get("SUPABASE_SERVICE_KEY", "service-key"))
    for k, v in env_overrides.items():
        if v is None:
            monkeypatch.delenv(k, raising=False)
        else:
            monkeypatch.setenv(k, v)
    sys.modules.pop("app.config", None)
    return importlib.import_module("app.config")


class TestSettingsCorsAndDefaults:
    def test_cors_origins_list_splits_trims_and_strips_slashes(self, monkeypatch):
        config_mod = _import_config_with_env(monkeypatch)
        try:
            cfg = config_mod.Settings(
                _env_file=None,
                supabase_url="https://example.supabase.co",
                supabase_service_key="service-key",
                cors_origin=" http://localhost:5173/ , https://deam-fods-web.onrender.com/ , ",
            )
            assert cfg.cors_origins_list == [
                "http://localhost:5173",
                "https://deam-fods-web.onrender.com",
            ]
        finally:
            sys.modules.pop("app.config", None)

    def test_cors_origins_plural_env_alias(self, monkeypatch):
        config_mod = _import_config_with_env(
            monkeypatch,
            CORS_ORIGINS="https://a.example.com/,https://b.example.com",
        )
        try:
            cfg = config_mod.Settings(_env_file=None)
            assert cfg.cors_origins_list == ["https://a.example.com", "https://b.example.com"]
        finally:
            sys.modules.pop("app.config", None)

    def test_gemini_api_key_defaults_empty(self, monkeypatch):
        config_mod = _import_config_with_env(monkeypatch, GEMINI_API_KEY=None)
        try:
            cfg = config_mod.Settings(
                _env_file=None,
                supabase_url="https://example.supabase.co",
                supabase_service_key="service-key",
            )
            assert cfg.gemini_api_key == ""
        finally:
            sys.modules.pop("app.config", None)

    def test_default_cors_includes_localhost_and_vercel_frontend(self, monkeypatch):
        config_mod = _import_config_with_env(
            monkeypatch,
            CORS_ORIGIN=None,
            CORS_ORIGINS=None,
        )
        try:
            cfg = config_mod.Settings(
                _env_file=None,
                supabase_url="https://example.supabase.co",
                supabase_service_key="service-key",
            )
            assert "http://localhost:5173" in cfg.cors_origins_list
            assert "https://auto-fix-zeta.vercel.app" in cfg.cors_origins_list
        finally:
            sys.modules.pop("app.config", None)


class TestSSEKeepalive:
    @pytest.mark.asyncio
    async def test_subscribe_emits_connected_keepalive_and_payload(self):
        events._subscribers.clear()
        events.set_loop(asyncio.get_running_loop())

        gen = events.subscribe(heartbeat_seconds=0.05)
        first = await anext(gen)
        assert first == ": connected\n\n"

        second = await anext(gen)
        assert second == ": keepalive\n\n"

        events.publish_tap({"mode": "asset_only", "rfid_uid": "04A3B2C1"})
        third = await anext(gen)
        assert third.startswith("data: ")
        assert '"rfid_uid": "04A3B2C1"' in third

        await gen.aclose()
        assert len(events._subscribers) == 0


class TestFastApiAppEndpointsAndCors:
    def test_root_health_and_cors_regex(self, monkeypatch):
        _import_config_with_env(
            monkeypatch,
            SUPABASE_URL="https://example.supabase.co",
            SUPABASE_SERVICE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.dummy",
            CORS_ORIGIN="http://localhost:5173/,https://custom.example.com/",
            CORS_ORIGIN_REGEX=r"^https://deam-fods-web(-[a-z0-9-]+)?\.onrender\.com$",
        )

        # Stub app.db so tests do not require network or real Supabase credentials
        fake_db = SimpleNamespace(supabase=MagicMock())
        monkeypatch.setitem(sys.modules, "app.db", fake_db)
        sys.modules.pop("app.main", None)

        main_mod = importlib.import_module("app.main")
        try:
            with TestClient(main_mod.app) as client:
                r_root = client.get("/")
                assert r_root.status_code == 200
                assert r_root.json()["status"] == "ok"

                r_health = client.get("/health")
                assert r_health.status_code == 200
                assert r_health.json() == {"status": "ok"}

                r_head = client.head("/health")
                assert r_head.status_code == 200

                r_cors_exact = client.options(
                    "/health",
                    headers={
                        "Origin": "https://custom.example.com",
                        "Access-Control-Request-Method": "GET",
                    },
                )
                assert r_cors_exact.headers.get("access-control-allow-origin") == "https://custom.example.com"

                r_cors_regex = client.options(
                    "/health",
                    headers={
                        "Origin": "https://deam-fods-web-x7k2.onrender.com",
                        "Access-Control-Request-Method": "GET",
                    },
                )
                assert (
                    r_cors_regex.headers.get("access-control-allow-origin")
                    == "https://deam-fods-web-x7k2.onrender.com"
                )

                r_cors_blocked = client.options(
                    "/health",
                    headers={
                        "Origin": "https://evil.onrender.com",
                        "Access-Control-Request-Method": "GET",
                    },
                )
                assert "access-control-allow-origin" not in r_cors_blocked.headers
        finally:
            for mod in ["app.config", "app.main"]:
                sys.modules.pop(mod, None)


class TestGeminiFallbackWithoutKey:
    def test_analyze_ticket_uses_fallback_when_api_key_empty(self, monkeypatch):
        _import_config_with_env(monkeypatch, GEMINI_API_KEY="")
        mock_supabase = MagicMock()
        monkeypatch.setitem(sys.modules, "app.db", SimpleNamespace(supabase=mock_supabase))
        sys.modules.pop("app.services.gemini", None)

        gemini_mod = importlib.import_module("app.services.gemini")
        try:
            gemini_mod.analyze_ticket(
                ticket_id="tkt-1",
                description="Motor overheating",
                device={"name": "Motor Alpha", "criticality": 4},
                last_incidents=[],
                image_paths=[],
            )
            mock_supabase.table.assert_called_once_with("tickets")
            update_payload = mock_supabase.table.return_value.update.call_args[0][0]
            assert update_payload["ai_status"] == "fallback"
            assert update_payload["priority_score"] == 54.0  # 0.6 * 50 + 6 * 4
        finally:
            for mod in ["app.config", "app.services.gemini"]:
                sys.modules.pop(mod, None)
