from fastapi.testclient import TestClient

from app.main import create_app
from app.supabase_gateway import SupabaseUnavailable

COMPANY_ID = "11111111-1111-1111-1111-111111111111"
ORIGINS = ("http://localhost:5173",)


class FakeGateway:
    def __init__(self) -> None:
        self.healthy = True
        self.users = {"admin-token": "admin-id", "candidato-token": "candidato-id"}
        self.roles: dict[str, str | None] = {
            "admin-id": "administrador",
            "candidato-id": "candidato",
        }
        self.companies = {COMPANY_ID: "Pendiente"}
        self.fail_auth = False
        self.fail_update = False

    def ping(self) -> bool:
        return self.healthy

    def user_id_from_token(self, access_token: str) -> str | None:
        if self.fail_auth:
            raise SupabaseUnavailable("caido")
        return self.users.get(access_token)

    def role_of(self, user_id: str) -> str | None:
        if self.fail_auth:
            raise SupabaseUnavailable("caido")
        return self.roles.get(user_id)

    def update_company_status(self, company_id: str, status: str) -> dict[str, str] | None:
        if self.fail_update:
            raise SupabaseUnavailable("caido")
        if company_id not in self.companies:
            return None
        self.companies[company_id] = status
        return {"id": company_id, "status": status}


def client_for(gateway: FakeGateway) -> TestClient:
    return TestClient(create_app(gateway, ORIGINS))


def test_health_ok() -> None:
    response = client_for(FakeGateway()).get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "supabase": "ok"}


def test_health_reports_supabase_down() -> None:
    gateway = FakeGateway()
    gateway.healthy = False
    response = client_for(gateway).get("/health")
    assert response.status_code == 503
    assert response.json() == {"status": "error", "supabase": "error"}


def test_patch_requires_bearer_token() -> None:
    response = client_for(FakeGateway()).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Aprobada"},
    )
    assert response.status_code == 401


def test_patch_rejects_invalid_token() -> None:
    response = client_for(FakeGateway()).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Aprobada"},
        headers={"Authorization": "Bearer otro"},
    )
    assert response.status_code == 401


def test_patch_rejects_non_admin() -> None:
    response = client_for(FakeGateway()).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Aprobada"},
        headers={"Authorization": "Bearer candidato-token"},
    )
    assert response.status_code == 403


def test_admin_can_approve_a_company() -> None:
    gateway = FakeGateway()
    response = client_for(gateway).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Aprobada"},
        headers={"Authorization": "Bearer admin-token"},
    )
    assert response.status_code == 200
    assert response.json() == {"id": COMPANY_ID, "status": "Aprobada"}
    assert gateway.companies[COMPANY_ID] == "Aprobada"


def test_unknown_company_is_404() -> None:
    response = client_for(FakeGateway()).patch(
        "/companies/22222222-2222-2222-2222-222222222222/status",
        json={"status": "Rechazada"},
        headers={"Authorization": "Bearer admin-token"},
    )
    assert response.status_code == 404


def test_invalid_status_is_422() -> None:
    response = client_for(FakeGateway()).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Publicada"},
        headers={"Authorization": "Bearer admin-token"},
    )
    assert response.status_code == 422


def test_invalid_company_id_is_422() -> None:
    response = client_for(FakeGateway()).patch(
        "/companies/no-es-uuid/status",
        json={"status": "Pendiente"},
        headers={"Authorization": "Bearer admin-token"},
    )
    assert response.status_code == 422


def test_supabase_outage_on_auth_is_503() -> None:
    gateway = FakeGateway()
    gateway.fail_auth = True
    response = client_for(gateway).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Aprobada"},
        headers={"Authorization": "Bearer admin-token"},
    )
    assert response.status_code == 503


def test_supabase_outage_on_update_is_503() -> None:
    gateway = FakeGateway()
    gateway.fail_update = True
    response = client_for(gateway).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Aprobada"},
        headers={"Authorization": "Bearer admin-token"},
    )
    assert response.status_code == 503


def test_user_without_profile_is_forbidden() -> None:
    gateway = FakeGateway()
    gateway.roles["admin-id"] = None
    response = client_for(gateway).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Aprobada"},
        headers={"Authorization": "Bearer admin-token"},
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "No hay perfil para este usuario."


def test_cors_allows_the_configured_origin() -> None:
    response = client_for(FakeGateway()).options(
        "/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_does_not_open_other_origins() -> None:
    response = client_for(FakeGateway()).get("/health", headers={"Origin": "https://otro.example"})
    assert "access-control-allow-origin" not in response.headers


def test_unknown_status_from_supabase_is_502() -> None:
    class WeirdGateway(FakeGateway):
        def update_company_status(self, company_id: str, status: str) -> dict[str, str] | None:
            return {"id": company_id, "status": "Raro"}

    response = client_for(WeirdGateway()).patch(
        f"/companies/{COMPANY_ID}/status",
        json={"status": "Aprobada"},
        headers={"Authorization": "Bearer admin-token"},
    )
    assert response.status_code == 502
