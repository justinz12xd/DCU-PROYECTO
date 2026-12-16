"""F4: vacantes, ATS, métricas y moderación. Carril de Jeremy."""
from collections import Counter
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Literal, Protocol
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app import validators
from app.supabase_gateway import SupabaseUnavailable

ECUADOR = timezone(timedelta(hours=-5))  # Ecuador no usa horario de verano.

Modality = Literal["Presencial", "Remoto", "Híbrido"]
VacancyStatus = Literal["Publicada", "Retirada"]
ApplicationStatus = Literal["Enviada", "En revisión", "Entrevista", "Aceptada", "Rechazada"]

# Transiciones válidas del ATS. Aceptada y Rechazada son finales.
ATS_TRANSITIONS: dict[str, frozenset[str]] = {
    "Enviada": frozenset({"En revisión", "Rechazada"}),
    "En revisión": frozenset({"Entrevista", "Rechazada"}),
    "Entrevista": frozenset({"Aceptada", "Rechazada"}),
    "Aceptada": frozenset(),
    "Rechazada": frozenset(),
}

METRIC_KEYS = {
    "users": ("profiles", "role", ("candidato", "empresa", "administrador")),
    "companies": ("companies", "status", ("Pendiente", "Aprobada", "Rechazada")),
    "vacancies": ("vacancies", "status", ("Publicada", "Retirada")),
    "applications": ("applications", "status", tuple(ATS_TRANSITIONS)),
}


class F4Gateway(Protocol):
    def user_id_from_token(self, access_token: str) -> str | None: ...

    def role_of(self, user_id: str) -> str | None: ...

    def company_of_owner(self, owner_id: str) -> dict[str, str] | None:
        """{"id", "status"} de la empresa del usuario, o None."""

    def insert_vacancy(self, row: dict[str, object]) -> dict[str, object]:
        """Fila creada."""

    def application_with_owner(self, application_id: str) -> dict[str, str] | None:
        """{"id", "status", "owner_id"} con el dueño de la empresa de la vacante, o None."""

    def update_application_status(self, application_id: str, current: str, new: str) -> dict[str, str] | None:
        """Fila actualizada, o None si ya no estaba en `current`."""

    def update_vacancy_status(self, vacancy_id: str, status: str) -> dict[str, str] | None:
        """Fila actualizada, o None si la vacante no existe."""

    def column_values(self, table: str, column: str) -> list[str]:
        """Valores de una columna en todas las filas."""


class VacancyIn(BaseModel):
    title: str
    description: str
    city: str = ""
    modality: Modality = "Presencial"
    area: str = ""
    salary_min: Decimal | None = None
    salary_max: Decimal | None = None
    closes_on: str | None = None


class Vacancy(BaseModel):
    id: UUID
    company_id: UUID
    title: str
    description: str
    city: str
    modality: Modality
    area: str
    salary_min: Decimal | None
    salary_max: Decimal | None
    closes_on: date | None
    status: VacancyStatus


class ApplicationStatusBody(BaseModel):
    status: ApplicationStatus


class ApplicationStatusResult(BaseModel):
    id: UUID
    status: ApplicationStatus


class VacancyStatusBody(BaseModel):
    status: VacancyStatus


class VacancyStatusResult(BaseModel):
    id: UUID
    status: VacancyStatus


@dataclass(frozen=True)
class User:
    id: str
    role: str


bearer = HTTPBearer(auto_error=False, description="access_token de la sesión de Supabase.")


@contextmanager
def supabase_errors() -> Iterator[None]:
    try:
        yield
    except SupabaseUnavailable as error:
        raise HTTPException(status_code=503, detail="Supabase no está disponible.") from error


def today_in_ecuador() -> date:
    return datetime.now(ECUADOR).date()


def vacancy_errors(body: VacancyIn, today: date) -> dict[str, str]:
    """Errores por campo, para mostrarlos junto a cada campo del formulario."""
    checks = {
        "title": validators.texto(body.title, 5, 120),
        "description": validators.texto(body.description, 20, 5000),
        "salary_min": None if body.salary_min is None else validators.monto(body.salary_min),
        "salary_max": None if body.salary_max is None else validators.monto(body.salary_max),
        "closes_on": None if body.closes_on is None else validators.fecha_cierre(body.closes_on, today),
    }
    if body.salary_min is not None and body.salary_max is not None and not checks["salary_min"] and not checks["salary_max"]:
        checks["salary_max"] = validators.rango_salarial(body.salary_min, body.salary_max)
    return {field: message for field, message in checks.items() if message}


def require_role(user: User, role: str, message: str) -> None:
    if user.role != role:
        raise HTTPException(status_code=403, detail=message)


def create_f4_router(gateway: F4Gateway) -> APIRouter:
    router = APIRouter()

    def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> User:
        if credentials is None:
            raise HTTPException(status_code=401, detail="Token ausente o inválido.")
        with supabase_errors():
            user_id = gateway.user_id_from_token(credentials.credentials)
            if user_id is None:
                raise HTTPException(status_code=401, detail="Token ausente o inválido.")
            role = gateway.role_of(user_id)
        if role is None:
            raise HTTPException(status_code=403, detail="No hay perfil para este usuario.")
        return User(id=user_id, role=role)

    @router.post(
        "/vacancies",
        status_code=201,
        tags=["vacantes"],
        summary="Publica una vacante",
        description=(
            "Solo una empresa Aprobada. Errores de campos: 422 con "
            '{"detail": {"campo": "mensaje"}}.'
        ),
    )
    def create_vacancy(body: VacancyIn, user: User = Depends(current_user)) -> Vacancy:
        require_role(user, "empresa", "Solo una empresa puede publicar vacantes.")
        with supabase_errors():
            company = gateway.company_of_owner(user.id)
        if company is None:
            raise HTTPException(status_code=403, detail="Registra tu empresa antes de publicar vacantes.")
        if company["status"] != "Aprobada":
            raise HTTPException(
                status_code=403,
                detail="Tu empresa debe estar Aprobada para publicar vacantes.",
            )
        errors = vacancy_errors(body, today_in_ecuador())
        if errors:
            raise HTTPException(status_code=422, detail=errors)
        row: dict[str, object] = {
            "company_id": company["id"],
            "title": body.title.strip(),
            "description": body.description.strip(),
            "city": body.city.strip(),
            "modality": body.modality,
            "area": body.area.strip(),
            "salary_min": None if body.salary_min is None else str(body.salary_min),
            "salary_max": None if body.salary_max is None else str(body.salary_max),
            "closes_on": body.closes_on,
            "status": "Publicada",
        }
        with supabase_errors():
            created = gateway.insert_vacancy(row)
        return Vacancy.model_validate(created)

    @router.patch(
        "/applications/{application_id}/status",
        tags=["postulaciones"],
        summary="Mueve una postulación en el ATS",
        description=(
            "Solo la empresa dueña de la vacante. Transiciones: Enviada → En revisión → "
            "Entrevista → Aceptada; cualquier estado no final → Rechazada. "
            "Transición inválida: 409."
        ),
    )
    def update_application_status(
        application_id: UUID,
        body: ApplicationStatusBody,
        user: User = Depends(current_user),
    ) -> ApplicationStatusResult:
        require_role(user, "empresa", "Solo una empresa puede cambiar el estado de una postulación.")
        with supabase_errors():
            application = gateway.application_with_owner(str(application_id))
        if application is None:
            raise HTTPException(status_code=404, detail="No existe una postulación con ese id.")
        if application["owner_id"] != user.id:
            raise HTTPException(
                status_code=403,
                detail="Solo la empresa dueña de la vacante cambia el estado de la postulación.",
            )
        current = application["status"]
        if body.status not in ATS_TRANSITIONS.get(current, frozenset()):
            raise HTTPException(
                status_code=409,
                detail=f"No se puede pasar una postulación de {current} a {body.status}.",
            )
        with supabase_errors():
            updated = gateway.update_application_status(str(application_id), current, body.status)
        if updated is None:
            raise HTTPException(
                status_code=409,
                detail="La postulación cambió mientras tanto. Vuelve a cargarla.",
            )
        return ApplicationStatusResult(id=application_id, status=body.status)

    @router.patch(
        "/vacancies/{vacancy_id}/status",
        tags=["vacantes"],
        summary="Modera una vacante",
        description="Solo un administrador. Retirada la oculta de la búsqueda; Publicada la repone.",
    )
    def moderate_vacancy(
        vacancy_id: UUID,
        body: VacancyStatusBody,
        user: User = Depends(current_user),
    ) -> VacancyStatusResult:
        require_role(user, "administrador", "Solo un administrador puede moderar vacantes.")
        with supabase_errors():
            updated = gateway.update_vacancy_status(str(vacancy_id), body.status)
        if updated is None:
            raise HTTPException(status_code=404, detail="No existe una vacante con ese id.")
        return VacancyStatusResult(id=vacancy_id, status=body.status)

    @router.get(
        "/admin/metrics",
        tags=["administración"],
        summary="Indicadores del tablero",
        description="Solo un administrador. Conteos por rol y por estado; los estados sin filas valen 0.",
    )
    def admin_metrics(user: User = Depends(current_user)) -> dict[str, dict[str, int]]:
        require_role(user, "administrador", "Solo un administrador puede ver los indicadores.")
        metrics: dict[str, dict[str, int]] = {}
        with supabase_errors():
            for name, (table, column, keys) in METRIC_KEYS.items():
                counts = Counter(gateway.column_values(table, column))
                metrics[name] = {key: counts[key] for key in keys}
        return metrics

    return router
