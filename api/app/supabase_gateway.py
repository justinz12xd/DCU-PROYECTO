from typing import Protocol
from uuid import UUID

import httpx

from app.config import Settings


class SupabaseUnavailable(Exception):
    """Supabase no respondió. El mensaje no incluye claves."""


class SupabaseGateway(Protocol):
    def ping(self) -> bool:
        """True si la clave de servicio puede leer consents."""

    def user_id_from_token(self, access_token: str) -> str | None:
        """Id del usuario, o None si el token no es válido."""

    def role_of(self, user_id: str) -> str | None:
        """Rol del perfil, o None si todavía no existe."""

    def update_company_status(self, company_id: str, status: str) -> dict[str, str] | None:
        """Fila actualizada, o None si la empresa no existe."""


class HttpSupabaseGateway:
    def __init__(self, settings: Settings, client: httpx.Client | None = None) -> None:
        self._settings = settings
        self._client = client

    def ping(self) -> bool:
        if not self._settings.configured:
            return False
        try:
            response = self._request(
                "GET",
                f"{self._settings.supabase_url}/rest/v1/consents",
                params={"select": "id", "limit": "1"},
                headers=self._service_headers(),
            )
        except SupabaseUnavailable:
            return False
        return response.status_code == 200

    def user_id_from_token(self, access_token: str) -> str | None:
        self._require_config()
        response = self._request(
            "GET",
            f"{self._settings.supabase_url}/auth/v1/user",
            headers={
                "apikey": self._settings.supabase_service_role_key,
                "Authorization": f"Bearer {access_token}",
            },
        )
        if response.status_code in (401, 403):
            return None
        if response.status_code != 200:
            raise SupabaseUnavailable("Supabase rechazó la consulta del usuario.")
        body = _json_object(response)
        return _as_uuid(body.get("id"))

    def role_of(self, user_id: str) -> str | None:
        self._require_config()
        safe_user_id = _as_uuid(user_id)
        if safe_user_id is None:
            return None
        response = self._request(
            "GET",
            f"{self._settings.supabase_url}/rest/v1/profiles",
            params={"id": f"eq.{safe_user_id}", "select": "role"},
            headers=self._service_headers(),
        )
        if response.status_code != 200:
            raise SupabaseUnavailable("No se pudo leer el perfil.")
        rows = _json_rows(response)
        if not rows:
            return None
        role = rows[0].get("role")
        if not isinstance(role, str):
            return None
        return role

    def update_company_status(self, company_id: str, status: str) -> dict[str, str] | None:
        self._require_config()
        safe_company_id = _as_uuid(company_id)
        if safe_company_id is None:
            raise SupabaseUnavailable("Id de empresa inválido.")
        response = self._request(
            "PATCH",
            f"{self._settings.supabase_url}/rest/v1/companies",
            params={"id": f"eq.{safe_company_id}"},
            json={"status": status},
            headers={
                **self._service_headers(),
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
        )
        if response.status_code >= 400:
            raise SupabaseUnavailable("No se pudo actualizar la empresa.")
        rows = _json_rows(response)
        if not rows:
            return None
        row_id = _as_uuid(rows[0].get("id")) or safe_company_id
        row_status = rows[0].get("status", status)
        return {"id": row_id, "status": str(row_status)}

    def _require_config(self) -> None:
        if not self._settings.configured:
            raise SupabaseUnavailable("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.")

    def _service_headers(self) -> dict[str, str]:
        key = self._settings.supabase_service_role_key
        return {
            "apikey": key,
            "Authorization": f"Bearer {key}",
        }

    def _request(self, method: str, url: str, **kwargs: object) -> httpx.Response:
        try:
            if self._client is not None:
                return self._client.request(method, url, **kwargs)
            with httpx.Client(timeout=8) as client:
                return client.request(method, url, **kwargs)
        except httpx.HTTPError as error:
            raise SupabaseUnavailable("No se pudo contactar a Supabase.") from error


def _as_uuid(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    try:
        return str(UUID(value))
    except ValueError:
        return None


def _json_object(response: httpx.Response) -> dict[str, object]:
    try:
        body = response.json()
    except ValueError as error:
        raise SupabaseUnavailable("Supabase devolvió una respuesta ilegible.") from error
    if not isinstance(body, dict):
        raise SupabaseUnavailable("Supabase devolvió una respuesta inesperada.")
    return body


def _json_rows(response: httpx.Response) -> list[dict[str, object]]:
    try:
        body = response.json()
    except ValueError as error:
        raise SupabaseUnavailable("Supabase devolvió una respuesta ilegible.") from error
    if not isinstance(body, list):
        raise SupabaseUnavailable("Supabase devolvió una respuesta inesperada.")
    rows: list[dict[str, object]] = []
    for item in body:
        if not isinstance(item, dict):
            raise SupabaseUnavailable("Supabase devolvió una fila inesperada.")
        rows.append(item)
    return rows
