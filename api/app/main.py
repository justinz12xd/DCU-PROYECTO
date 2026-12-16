from typing import Literal
from uuid import UUID

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.config import load_settings
from app.f4 import create_f4_router
from app.f4_gateway import HttpF4Gateway
from app.supabase_gateway import SupabaseGateway, SupabaseUnavailable

CompanyStatus = Literal["Pendiente", "Aprobada", "Rechazada"]


class CompanyStatusBody(BaseModel):
    status: CompanyStatus


class CompanyStatusResult(BaseModel):
    id: UUID
    status: CompanyStatus


def create_app(gateway: SupabaseGateway, origins: tuple[str, ...]) -> FastAPI:
    app = FastAPI(
        title="API Plataforma de Empleo ULEAM",
        version="0.9.0",
        summary="Salud de la cadena, estado de empresas y F4: vacantes, ATS, métricas y moderación.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(origins),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.get("/health", tags=["salud"])
    def health() -> JSONResponse:
        alive = gateway.ping()
        if not alive:
            return JSONResponse(
                status_code=503,
                content={"status": "error", "supabase": "error"},
            )
        return JSONResponse(content={"status": "ok", "supabase": "ok"})

    @app.patch(
        "/companies/{company_id}/status",
        tags=["empresas"],
        summary="Cambia el estado de una empresa",
        description=(
            "Solo un administrador. Los documentos de la empresa se suben desde el "
            "navegador al bucket documentos-empresa; esta ruta no recibe el PDF."
        ),
    )
    def update_company_status(
        company_id: UUID,
        body: CompanyStatusBody,
        authorization: str | None = Header(default=None),
    ) -> CompanyStatusResult:
        token = bearer_token(authorization)
        if token is None:
            raise HTTPException(status_code=401, detail="Token ausente o inválido.")
        try:
            user_id = gateway.user_id_from_token(token)
            if user_id is None:
                raise HTTPException(status_code=401, detail="Token ausente o inválido.")
            role = gateway.role_of(user_id)
        except SupabaseUnavailable as error:
            raise HTTPException(status_code=503, detail="Supabase no está disponible.") from error
        if role is None:
            raise HTTPException(status_code=403, detail="No hay perfil para este usuario.")
        if role != "administrador":
            raise HTTPException(
                status_code=403,
                detail="Solo un administrador puede cambiar el estado de la empresa.",
            )
        try:
            updated = gateway.update_company_status(str(company_id), body.status)
        except SupabaseUnavailable as error:
            raise HTTPException(status_code=503, detail="Supabase no está disponible.") from error
        if updated is None:
            raise HTTPException(status_code=404, detail="No existe una empresa con ese id.")
        return CompanyStatusResult(id=UUID(updated["id"]), status=as_company_status(updated["status"]))

    app.include_router(create_f4_router(gateway))

    return app


def bearer_token(authorization: str | None) -> str | None:
    if authorization is None:
        return None
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        return None
    return token.strip()


def as_company_status(value: str) -> CompanyStatus:
    if value == "Pendiente":
        return "Pendiente"
    if value == "Aprobada":
        return "Aprobada"
    if value == "Rechazada":
        return "Rechazada"
    raise HTTPException(status_code=502, detail="Supabase devolvió un estado de empresa desconocido.")


settings = load_settings()
app = create_app(HttpF4Gateway(settings), settings.allowed_origins)
