"""Reglas de validación compartidas con el frontend.

Fuente de verdad: docs/validaciones.md (mismas reglas, ejemplos y mensajes en JavaScript).
Cada regla devuelve el mensaje de error en español, o None si el valor es válido.
"""

import re
from datetime import date
from decimal import Decimal
from urllib.parse import urlsplit

CEDULA_INVALIDA = "Ingresa una cédula ecuatoriana válida de 10 dígitos."
RUC_INVALIDO = "Ingresa un RUC ecuatoriano válido de 13 dígitos."
CORREO_INVALIDO = "Ingresa un correo electrónico válido, por ejemplo nombre@uleam.edu.ec."
CELULAR_INVALIDO = "Ingresa un número de celular de 10 dígitos que empiece con 09."
CONTRASENA_INVALIDA = (
    "La contraseña debe tener entre 8 y 72 caracteres e incluir al menos "
    "una mayúscula, una minúscula y un número."
)
FECHA_CIERRE_INVALIDA = "Ingresa una fecha de cierre válida (AAAA-MM-DD) que no sea anterior a hoy."
FECHA_NACIMIENTO_INVALIDA = (
    "Ingresa una fecha de nacimiento válida (AAAA-MM-DD); debes tener entre 18 y 100 años."
)
MONTO_INVALIDO = "Ingresa un monto entre 0 y 100000 con máximo 2 decimales."
RANGO_SALARIAL_INVALIDO = "El salario mínimo no puede ser mayor que el salario máximo."
ARCHIVO_PDF_INVALIDO = "Sube un archivo PDF de máximo 5 MB."
URL_INVALIDA = "Ingresa una URL válida que empiece con http:// o https://."
CONSENTIMIENTO_INVALIDO = (
    "Debes aceptar los términos y condiciones y la política de privacidad para continuar."
)
TEXTO_INVALIDO = "El texto debe tener entre {minimo} y {maximo} caracteres."

MAX_PDF_BYTES = 5 * 1024 * 1024  # mismo límite que el bucket de Supabase


def _provincia_valida(digitos: str) -> bool:
    provincia = int(digitos[:2])
    return 1 <= provincia <= 24 or provincia == 30


def cedula(valor: object) -> str | None:
    if not isinstance(valor, str) or not re.fullmatch(r"[0-9]{10}", valor):
        return CEDULA_INVALIDA
    if not _provincia_valida(valor) or int(valor[2]) > 5:
        return CEDULA_INVALIDA
    suma = 0
    for posicion, digito in enumerate(valor[:9]):
        producto = int(digito) * (2 if posicion % 2 == 0 else 1)
        suma += producto - 9 if producto > 9 else producto
    return None if (10 - suma % 10) % 10 == int(valor[9]) else CEDULA_INVALIDA


def ruc(valor: object) -> str | None:
    if not isinstance(valor, str) or not re.fullmatch(r"[0-9]{13}", valor):
        return RUC_INVALIDO
    if not _provincia_valida(valor) or valor[10:] == "000":
        return RUC_INVALIDO
    tercer_digito = int(valor[2])
    if tercer_digito <= 5:
        return None if cedula(valor[:10]) is None else RUC_INVALIDO
    # 6 = entidad pública, 9 = sociedad privada: el SRI ya no garantiza su dígito verificador.
    return None if tercer_digito in (6, 9) else RUC_INVALIDO


def correo(valor: object) -> str | None:
    if not isinstance(valor, str):
        return CORREO_INVALIDO
    valor = valor.strip()
    if len(valor) > 254 or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]{2,}", valor):
        return CORREO_INVALIDO
    return None


def celular(valor: object) -> str | None:
    if isinstance(valor, str) and re.fullmatch(r"09[0-9]{8}", valor):
        return None
    return CELULAR_INVALIDO


def contrasena(valor: object) -> str | None:
    if (
        isinstance(valor, str)
        and 8 <= len(valor) <= 72
        and re.search(r"[A-Z]", valor)
        and re.search(r"[a-z]", valor)
        and re.search(r"[0-9]", valor)
    ):
        return None
    return CONTRASENA_INVALIDA


def _fecha(valor: object) -> date | None:
    # fromisoformat acepta otros formatos (p. ej. 20261215); el regex exige AAAA-MM-DD.
    if not isinstance(valor, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", valor):
        return None
    try:
        return date.fromisoformat(valor)
    except ValueError:
        return None


def fecha_cierre(valor: object, today: date) -> str | None:
    fecha = _fecha(valor)
    return None if fecha is not None and fecha >= today else FECHA_CIERRE_INVALIDA


def fecha_nacimiento(valor: object, today: date) -> str | None:
    fecha = _fecha(valor)
    if fecha is None:
        return FECHA_NACIMIENTO_INVALIDA
    edad = today.year - fecha.year - ((today.month, today.day) < (fecha.month, fecha.day))
    return None if 18 <= edad <= 100 else FECHA_NACIMIENTO_INVALIDA


def _decimal(valor: object) -> Decimal | None:
    if isinstance(valor, str):
        return Decimal(valor) if re.fullmatch(r"[0-9]+(\.[0-9]+)?", valor) else None
    if isinstance(valor, (int, float, Decimal)) and not isinstance(valor, bool):
        numero = Decimal(str(valor))
        return numero if numero.is_finite() else None
    return None


def monto(valor: object) -> str | None:
    numero = _decimal(valor)
    if numero is None or not 0 <= numero <= 100000:
        return MONTO_INVALIDO
    # Comparación exacta: 1.50 es válido, 10.555 no.
    return None if numero == numero.quantize(Decimal("0.01")) else MONTO_INVALIDO


def rango_salarial(minimo: object, maximo: object) -> str | None:
    if error := monto(minimo) or monto(maximo):
        return error
    return RANGO_SALARIAL_INVALIDO if _decimal(minimo) > _decimal(maximo) else None


def archivo_pdf(nombre: object, tipo_mime: object, tamano_bytes: object) -> str | None:
    if (
        isinstance(nombre, str)
        and nombre.lower().endswith(".pdf")
        and tipo_mime == "application/pdf"
        and type(tamano_bytes) is int
        and 0 < tamano_bytes <= MAX_PDF_BYTES
    ):
        return None
    return ARCHIVO_PDF_INVALIDO


def url(valor: object) -> str | None:
    if not isinstance(valor, str) or len(valor) > 2048 or re.search(r"\s", valor):
        return URL_INVALIDA
    try:
        partes = urlsplit(valor)
    except ValueError:
        return URL_INVALIDA
    if partes.scheme in ("http", "https") and "." in (partes.hostname or ""):
        return None
    return URL_INVALIDA


def consentimiento(aceptado: object, documento: object, version: object) -> str | None:
    if (
        aceptado is True
        and documento in ("terminos", "privacidad")
        and isinstance(version, str)
        and version.strip()
    ):
        return None
    return CONSENTIMIENTO_INVALIDO


def texto(valor: object, minimo: int, maximo: int) -> str | None:
    if isinstance(valor, str) and minimo <= len(valor.strip()) <= maximo:
        return None
    return TEXTO_INVALIDO.format(minimo=minimo, maximo=maximo)
