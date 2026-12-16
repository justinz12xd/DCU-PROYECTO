"""Acceso a Supabase para F4. Reusa la conexión y la clave de servicio del gateway de Justin."""
from datetime import datetime, timezone

import httpx

from app.supabase_gateway import HttpSupabaseGateway, SupabaseUnavailable, _as_uuid, _json_rows


class HttpF4Gateway(HttpSupabaseGateway):
    def company_of_owner(self, owner_id: str) -> dict[str, str] | None:
        safe_owner_id = _as_uuid(owner_id)
        if safe_owner_id is None:
            return None
        rows = self._select("companies", {"owner_id": f"eq.{safe_owner_id}", "select": "id,status"})
        if not rows:
            return None
        return {"id": str(rows[0].get("id")), "status": str(rows[0].get("status"))}

    def insert_vacancy(self, row: dict[str, object]) -> dict[str, object]:
        rows = self._write("POST", "vacancies", {}, row)
        if not rows:
            raise SupabaseUnavailable("Supabase no devolvió la vacante creada.")
        return rows[0]

    def application_with_owner(self, application_id: str) -> dict[str, str] | None:
        safe_id = _as_uuid(application_id)
        if safe_id is None:
            return None
        rows = self._select(
            "applications",
            {"id": f"eq.{safe_id}", "select": "id,status,vacancies(companies(owner_id))"},
        )
        if not rows:
            return None
        vacancy = rows[0].get("vacancies")
        company = vacancy.get("companies") if isinstance(vacancy, dict) else None
        owner_id = company.get("owner_id") if isinstance(company, dict) else None
        return {"id": safe_id, "status": str(rows[0].get("status")), "owner_id": str(owner_id)}

    def update_application_status(self, application_id: str, current: str, new: str) -> dict[str, str] | None:
        safe_id = _as_uuid(application_id)
        if safe_id is None:
            return None
        # El filtro por el estado actual evita pisar un cambio hecho al mismo tiempo.
        rows = self._write(
            "PATCH",
            "applications",
            {"id": f"eq.{safe_id}", "status": f"eq.{current}"},
            {"status": new, "updated_at": datetime.now(timezone.utc).isoformat()},
        )
        return {"id": safe_id, "status": new} if rows else None

    def update_vacancy_status(self, vacancy_id: str, status: str) -> dict[str, str] | None:
        safe_id = _as_uuid(vacancy_id)
        if safe_id is None:
            return None
        rows = self._write("PATCH", "vacancies", {"id": f"eq.{safe_id}"}, {"status": status})
        return {"id": safe_id, "status": status} if rows else None

    def column_values(self, table: str, column: str) -> list[str]:
        # ponytail: trae la columna entera y cuenta en Python; PostgREST corta en 1000 filas
        # por defecto. Si el volumen crece, pasar a una función SQL con count(*) group by.
        rows = self._select(table, {"select": column})
        return [str(row[column]) for row in rows if column in row]

    def _select(self, table: str, params: dict[str, str]) -> list[dict[str, object]]:
        self._require_config()
        response = self._request(
            "GET",
            f"{self._settings.supabase_url}/rest/v1/{table}",
            params=params,
            headers=self._service_headers(),
        )
        if response.status_code != 200:
            raise SupabaseUnavailable(f"No se pudo leer {table}.")
        return _json_rows(response)

    def _write(
        self, method: str, table: str, params: dict[str, str], body: dict[str, object]
    ) -> list[dict[str, object]]:
        self._require_config()
        response: httpx.Response = self._request(
            method,
            f"{self._settings.supabase_url}/rest/v1/{table}",
            params=params,
            json=body,
            headers={
                **self._service_headers(),
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
        )
        if response.status_code >= 400:
            raise SupabaseUnavailable(f"No se pudo escribir en {table}.")
        return _json_rows(response)
