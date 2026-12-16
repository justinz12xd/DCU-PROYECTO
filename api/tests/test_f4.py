from datetime import date

import pytest
from fastapi.testclient import TestClient

from app import f4
from app.main import create_app
from app.supabase_gateway import SupabaseUnavailable

ORIGINS = ("http://localhost:5173",)
COMPANY_ID = "11111111-1111-1111-1111-111111111111"
EMPRESA_ID = "22222222-2222-2222-2222-222222222222"
OTRA_EMPRESA_ID = "33333333-3333-3333-3333-333333333333"
APPLICATION_ID = "44444444-4444-4444-4444-444444444444"
VACANCY_ID = "55555555-5555-5555-5555-555555555555"

TOKENS = {
    "empresa": EMPRESA_ID,
    "otra-empresa": OTRA_EMPRESA_ID,
    "candidato": "66666666-6666-6666-6666-666666666666",
    "admin": "77777777-7777-7777-7777-777777777777",
}
ROLES = {
    EMPRESA_ID: "empresa",
    OTRA_EMPRESA_ID: "empresa",
    TOKENS["candidato"]: "candidato",
    TOKENS["admin"]: "administrador",
}

VALID_VACANCY = {
    "title": "Desarrollador junior",
    "description": "Desarrollo web con React y FastAPI en un equipo pequeño.",
    "city": "Manta",
    "modality": "Híbrido",
    "salary_min": 600,
    "salary_max": 900.5,
    "closes_on": "2026-12-31",
}


class FakeGateway:
    def __init__(self) -> None:
        self.company_status: str | None = "Aprobada"
        self.application = {"id": APPLICATION_ID, "status": "Enviada", "owner_id": EMPRESA_ID}
        self.vacancies = {VACANCY_ID: "Publicada"}
        self.inserted: list[dict[str, object]] = []
        self.down = False
        self.concurrent_change = False
        self.rows = {
            ("profiles", "role"): ["candidato", "candidato", "empresa", "administrador"],
            ("companies", "status"): ["Aprobada", "Pendiente"],
            ("vacancies", "status"): ["Publicada"],
            ("applications", "status"): ["Enviada", "En revisión", "Enviada"],
        }

    def _check(self) -> None:
        if self.down:
            raise SupabaseUnavailable("caido")

    def ping(self) -> bool:
        return True

    def user_id_from_token(self, access_token: str) -> str | None:
        self._check()
        return TOKENS.get(access_token)

    def role_of(self, user_id: str) -> str | None:
        self._check()
        return ROLES.get(user_id)

    def company_of_owner(self, owner_id: str) -> dict[str, str] | None:
        self._check()
        if owner_id != EMPRESA_ID or self.company_status is None:
            return None
        return {"id": COMPANY_ID, "status": self.company_status}

    def insert_vacancy(self, row: dict[str, object]) -> dict[str, object]:
        self._check()
        self.inserted.append(row)
        return {**row, "id": VACANCY_ID, "created_at": "2026-12-15T20:00:00Z"}

    def application_with_owner(self, application_id: str) -> dict[str, str] | None:
        self._check()
        return dict(self.application) if application_id == APPLICATION_ID else None

    def update_application_status(self, application_id: str, current: str, new: str) -> dict[str, str] | None:
        self._check()
        if self.concurrent_change or self.application["status"] != current:
            return None
        self.application["status"] = new
        return {"id": application_id, "status": new}

    def update_vacancy_status(self, vacancy_id: str, status: str) -> dict[str, str] | None:
        self._check()
        if vacancy_id not in self.vacancies:
            return None
        self.vacancies[vacancy_id] = status
        return {"id": vacancy_id, "status": status}

    def column_values(self, table: str, column: str) -> list[str]:
        self._check()
        return self.rows[(table, column)]


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(f4, "today_in_ecuador", lambda: date(2026, 12, 15))


def client_for(gateway: FakeGateway) -> TestClient:
    return TestClient(create_app(gateway, ORIGINS))


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# POST /vacancies


def test_approved_company_publishes_a_vacancy() -> None:
    gateway = FakeGateway()
    response = client_for(gateway).post("/vacancies", json=VALID_VACANCY, headers=auth("empresa"))
    assert response.status_code == 201
    body = response.json()
    assert body["id"] == VACANCY_ID
    assert body["company_id"] == COMPANY_ID
    assert body["status"] == "Publicada"
    assert gateway.inserted[0]["company_id"] == COMPANY_ID
    assert gateway.inserted[0]["status"] == "Publicada"
    assert gateway.inserted[0]["salary_max"] == "900.5"


@pytest.mark.parametrize("status", ["Pendiente", "Rechazada"])
def test_company_not_approved_cannot_publish(status: str) -> None:
    gateway = FakeGateway()
    gateway.company_status = status
    response = client_for(gateway).post("/vacancies", json=VALID_VACANCY, headers=auth("empresa"))
    assert response.status_code == 403
    assert response.json()["detail"] == "Tu empresa debe estar Aprobada para publicar vacantes."
    assert gateway.inserted == []


def test_user_without_company_cannot_publish() -> None:
    gateway = FakeGateway()
    gateway.company_status = None
    response = client_for(gateway).post("/vacancies", json=VALID_VACANCY, headers=auth("empresa"))
    assert response.status_code == 403
    assert response.json()["detail"] == "Registra tu empresa antes de publicar vacantes."


def test_candidate_cannot_publish() -> None:
    response = client_for(FakeGateway()).post("/vacancies", json=VALID_VACANCY, headers=auth("candidato"))
    assert response.status_code == 403


def test_publish_requires_token() -> None:
    response = client_for(FakeGateway()).post("/vacancies", json=VALID_VACANCY)
    assert response.status_code == 401
    assert response.json()["detail"] == "Token ausente o inválido."


def test_publish_rejects_unknown_token() -> None:
    response = client_for(FakeGateway()).post("/vacancies", json=VALID_VACANCY, headers=auth("otro"))
    assert response.status_code == 401


def test_invalid_fields_return_a_message_per_field() -> None:
    gateway = FakeGateway()
    body = {
        **VALID_VACANCY,
        "title": "Dev",
        "salary_min": 1000,
        "salary_max": 500,
        "closes_on": "2026-12-01",
    }
    response = client_for(gateway).post("/vacancies", json=body, headers=auth("empresa"))
    assert response.status_code == 422
    assert response.json()["detail"] == {
        "title": "El texto debe tener entre 5 y 120 caracteres.",
        "salary_max": "El salario mínimo no puede ser mayor que el salario máximo.",
        "closes_on": "Ingresa una fecha de cierre válida (AAAA-MM-DD) que no sea anterior a hoy.",
    }
    assert gateway.inserted == []


def test_salary_with_three_decimals_is_rejected() -> None:
    body = {**VALID_VACANCY, "salary_min": 10.555}
    response = client_for(FakeGateway()).post("/vacancies", json=body, headers=auth("empresa"))
    assert response.status_code == 422
    assert response.json()["detail"] == {"salary_min": "Ingresa un monto entre 0 y 100000 con máximo 2 decimales."}


def test_publish_reports_supabase_outage() -> None:
    gateway = FakeGateway()
    gateway.down = True
    response = client_for(gateway).post("/vacancies", json=VALID_VACANCY, headers=auth("empresa"))
    assert response.status_code == 503


# PATCH /applications/{id}/status


@pytest.mark.parametrize(
    ("current", "new"),
    [
        ("Enviada", "En revisión"),
        ("En revisión", "Entrevista"),
        ("Entrevista", "Aceptada"),
        ("Enviada", "Rechazada"),
        ("Entrevista", "Rechazada"),
    ],
)
def test_valid_ats_transitions(current: str, new: str) -> None:
    gateway = FakeGateway()
    gateway.application["status"] = current
    response = client_for(gateway).patch(
        f"/applications/{APPLICATION_ID}/status", json={"status": new}, headers=auth("empresa")
    )
    assert response.status_code == 200
    assert response.json() == {"id": APPLICATION_ID, "status": new}
    assert gateway.application["status"] == new


@pytest.mark.parametrize(
    ("current", "new"),
    [
        ("Enviada", "Aceptada"),
        ("Enviada", "Entrevista"),
        ("Aceptada", "Rechazada"),
        ("Rechazada", "En revisión"),
        ("En revisión", "Enviada"),
    ],
)
def test_invalid_ats_transitions_are_409(current: str, new: str) -> None:
    gateway = FakeGateway()
    gateway.application["status"] = current
    response = client_for(gateway).patch(
        f"/applications/{APPLICATION_ID}/status", json={"status": new}, headers=auth("empresa")
    )
    assert response.status_code == 409
    assert response.json()["detail"] == f"No se puede pasar una postulación de {current} a {new}."
    assert gateway.application["status"] == current


def test_other_company_cannot_move_the_application() -> None:
    gateway = FakeGateway()
    response = client_for(gateway).patch(
        f"/applications/{APPLICATION_ID}/status", json={"status": "En revisión"}, headers=auth("otra-empresa")
    )
    assert response.status_code == 403
    assert gateway.application["status"] == "Enviada"


def test_candidate_cannot_move_the_application() -> None:
    response = client_for(FakeGateway()).patch(
        f"/applications/{APPLICATION_ID}/status", json={"status": "Aceptada"}, headers=auth("candidato")
    )
    assert response.status_code == 403


def test_unknown_application_is_404() -> None:
    response = client_for(FakeGateway()).patch(
        f"/applications/{VACANCY_ID}/status", json={"status": "En revisión"}, headers=auth("empresa")
    )
    assert response.status_code == 404


def test_unknown_application_status_is_422() -> None:
    response = client_for(FakeGateway()).patch(
        f"/applications/{APPLICATION_ID}/status", json={"status": "Contratada"}, headers=auth("empresa")
    )
    assert response.status_code == 422


def test_concurrent_change_is_409() -> None:
    gateway = FakeGateway()
    gateway.concurrent_change = True
    response = client_for(gateway).patch(
        f"/applications/{APPLICATION_ID}/status", json={"status": "En revisión"}, headers=auth("empresa")
    )
    assert response.status_code == 409
    assert response.json()["detail"] == "La postulación cambió mientras tanto. Vuelve a cargarla."


# PATCH /vacancies/{id}/status (moderación)


def test_admin_retires_a_vacancy() -> None:
    gateway = FakeGateway()
    response = client_for(gateway).patch(
        f"/vacancies/{VACANCY_ID}/status", json={"status": "Retirada"}, headers=auth("admin")
    )
    assert response.status_code == 200
    assert response.json() == {"id": VACANCY_ID, "status": "Retirada"}
    assert gateway.vacancies[VACANCY_ID] == "Retirada"


def test_company_cannot_moderate() -> None:
    gateway = FakeGateway()
    response = client_for(gateway).patch(
        f"/vacancies/{VACANCY_ID}/status", json={"status": "Retirada"}, headers=auth("empresa")
    )
    assert response.status_code == 403
    assert gateway.vacancies[VACANCY_ID] == "Publicada"


def test_moderating_unknown_vacancy_is_404() -> None:
    response = client_for(FakeGateway()).patch(
        f"/vacancies/{APPLICATION_ID}/status", json={"status": "Retirada"}, headers=auth("admin")
    )
    assert response.status_code == 404


# GET /admin/metrics


def test_admin_gets_counts_with_zeros() -> None:
    response = client_for(FakeGateway()).get("/admin/metrics", headers=auth("admin"))
    assert response.status_code == 200
    assert response.json() == {
        "users": {"candidato": 2, "empresa": 1, "administrador": 1},
        "companies": {"Pendiente": 1, "Aprobada": 1, "Rechazada": 0},
        "vacancies": {"Publicada": 1, "Retirada": 0},
        "applications": {"Enviada": 2, "En revisión": 1, "Entrevista": 0, "Aceptada": 0, "Rechazada": 0},
    }


def test_non_admin_cannot_see_metrics() -> None:
    response = client_for(FakeGateway()).get("/admin/metrics", headers=auth("empresa"))
    assert response.status_code == 403


def test_metrics_report_supabase_outage() -> None:
    gateway = FakeGateway()
    gateway.down = True
    response = client_for(gateway).get("/admin/metrics", headers=auth("admin"))
    assert response.status_code == 503


# CORS: el front publica con POST; PATCH sigue permitido.


@pytest.mark.parametrize("method", ["POST", "PATCH"])
def test_cors_allows_post_and_patch(method: str) -> None:
    response = client_for(FakeGateway()).options(
        "/vacancies",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": method,
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert response.status_code == 200
    assert method in response.headers["access-control-allow-methods"]


def test_openapi_lists_f4_routes() -> None:
    paths = client_for(FakeGateway()).get("/openapi.json").json()["paths"]
    assert "post" in paths["/vacancies"]
    assert "patch" in paths["/applications/{application_id}/status"]
    assert "patch" in paths["/vacancies/{vacancy_id}/status"]
    assert "get" in paths["/admin/metrics"]
    assert "patch" in paths["/companies/{company_id}/status"]
