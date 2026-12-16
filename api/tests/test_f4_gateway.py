import json
from collections.abc import Callable

import httpx
import pytest

from app.config import Settings
from app.f4_gateway import HttpF4Gateway
from app.supabase_gateway import SupabaseUnavailable

SETTINGS = Settings(
    supabase_url="https://ejemplo.supabase.co",
    supabase_service_role_key="service-key",
    allowed_origins=("http://localhost:5173",),
)
APPLICATION_ID = "44444444-4444-4444-4444-444444444444"
OWNER_ID = "22222222-2222-2222-2222-222222222222"


def gateway_with(handler: Callable[[httpx.Request], httpx.Response]) -> HttpF4Gateway:
    return HttpF4Gateway(SETTINGS, httpx.Client(transport=httpx.MockTransport(handler)))


def test_application_owner_comes_from_the_embedded_company() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/rest/v1/applications"
        assert request.url.params["select"] == "id,status,vacancies(companies(owner_id))"
        assert request.headers["apikey"] == "service-key"
        return httpx.Response(
            200,
            json=[{"id": APPLICATION_ID, "status": "Enviada", "vacancies": {"companies": {"owner_id": OWNER_ID}}}],
        )

    assert gateway_with(handler).application_with_owner(APPLICATION_ID) == {
        "id": APPLICATION_ID,
        "status": "Enviada",
        "owner_id": OWNER_ID,
    }


def test_application_update_filters_by_current_status() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "PATCH"
        assert request.url.params["id"] == f"eq.{APPLICATION_ID}"
        assert request.url.params["status"] == "eq.En revisión"
        assert json.loads(request.content)["status"] == "Entrevista"
        assert request.headers["prefer"] == "return=representation"
        return httpx.Response(200, json=[])

    assert gateway_with(handler).update_application_status(APPLICATION_ID, "En revisión", "Entrevista") is None


def test_company_of_owner_reads_status() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.params["owner_id"] == f"eq.{OWNER_ID}"
        return httpx.Response(200, json=[{"id": "c1", "status": "Aprobada"}])

    assert gateway_with(handler).company_of_owner(OWNER_ID) == {"id": "c1", "status": "Aprobada"}


def test_supabase_error_on_insert_raises() -> None:
    gateway = gateway_with(lambda request: httpx.Response(400, json={"message": "check"}))
    with pytest.raises(SupabaseUnavailable):
        gateway.insert_vacancy({"title": "x"})
