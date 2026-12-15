import json
from collections.abc import Callable

import httpx

from app.config import Settings
from app.supabase_gateway import HttpSupabaseGateway, SupabaseUnavailable

USER_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"

SETTINGS = Settings(
    supabase_url="https://ejemplo.supabase.co",
    supabase_service_role_key="service-key",
    allowed_origins=("http://localhost:5173",),
)


def gateway_with(handler: Callable[[httpx.Request], httpx.Response]) -> HttpSupabaseGateway:
    return HttpSupabaseGateway(SETTINGS, httpx.Client(transport=httpx.MockTransport(handler)))


def test_ping_is_false_without_config() -> None:
    empty = Settings(supabase_url="", supabase_service_role_key="", allowed_origins=("http://localhost:5173",))
    assert HttpSupabaseGateway(empty).ping() is False


def test_ping_reads_consents() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/rest/v1/consents"
        assert request.headers["apikey"] == "service-key"
        return httpx.Response(200, json=[])

    assert gateway_with(handler).ping() is True


def test_invalid_token_returns_none() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers["authorization"] == "Bearer access-token"
        return httpx.Response(401, json={"message": "invalid"})

    assert gateway_with(handler).user_id_from_token("access-token") is None


def test_role_missing_profile_returns_none() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert f"id=eq.{USER_ID}" in str(request.url)
        return httpx.Response(200, json=[])

    assert gateway_with(handler).role_of(USER_ID) is None


def test_role_does_not_query_a_non_uuid() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise AssertionError(f"no debía consultar {request.url}")

    assert gateway_with(handler).role_of("user-1") is None


def test_update_returns_none_when_company_is_missing() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "PATCH"
        assert json.loads(request.content) == {"status": "Aprobada"}
        return httpx.Response(200, json=[])

    updated = gateway_with(handler).update_company_status(
        "11111111-1111-1111-1111-111111111111",
        "Aprobada",
    )
    assert updated is None


def test_update_failure_does_not_leak_the_service_key() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(500, json={"message": "service-key should not be copied"})

    gateway = gateway_with(handler)
    try:
        gateway.update_company_status("11111111-1111-1111-1111-111111111111", "Pendiente")
    except SupabaseUnavailable as error:
        assert "service-key" not in str(error)
    else:
        raise AssertionError("tenía que fallar")
