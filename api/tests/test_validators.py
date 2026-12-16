"""Casos de docs/validaciones.md. Si cambias un ejemplo o mensaje aquí, cámbialo también allá."""

from datetime import date
from decimal import Decimal

import pytest

from app import validators as v

HOY = date(2026, 12, 15)
TITULO = (5, 120)
DESCRIPCION = (20, 5000)

CASOS = [
    # 1. Cédula
    (v.cedula, ("1710034065",), None),
    (v.cedula, ("1312345679",), None),
    (v.cedula, ("0912345675",), None),
    (v.cedula, ("171003406",), v.CEDULA_INVALIDA),
    (v.cedula, ("17100340AB",), v.CEDULA_INVALIDA),
    (v.cedula, ("2510034065",), v.CEDULA_INVALIDA),
    (v.cedula, ("1760034064",), v.CEDULA_INVALIDA),
    (v.cedula, ("1710034064",), v.CEDULA_INVALIDA),
    # 2. RUC
    (v.ruc, ("1710034065001",), None),
    (v.ruc, ("1360012340001",), None),
    (v.ruc, ("1790012345001",), None),
    (v.ruc, ("171003406500",), v.RUC_INVALIDO),
    (v.ruc, ("1710034065000",), v.RUC_INVALIDO),
    (v.ruc, ("1710034064001",), v.RUC_INVALIDO),
    (v.ruc, ("1770012345001",), v.RUC_INVALIDO),
    (v.ruc, ("2590012345001",), v.RUC_INVALIDO),
    # 3. Correo
    (v.correo, ("estudiante@uleam.edu.ec",), None),
    (v.correo, ("  ana.perez@gmail.com  ",), None),
    (v.correo, ("ana.perez@",), v.CORREO_INVALIDO),
    (v.correo, ("ana perez@gmail.com",), v.CORREO_INVALIDO),
    (v.correo, ("ana@gmail.c",), v.CORREO_INVALIDO),
    (v.correo, ("a" * 245 + "@uleam.edu.ec",), v.CORREO_INVALIDO),
    # 4. Celular
    (v.celular, ("0991234567",), None),
    (v.celular, ("0987654321",), None),
    (v.celular, ("991234567",), v.CELULAR_INVALIDO),
    (v.celular, ("+593991234567",), v.CELULAR_INVALIDO),
    (v.celular, ("0221234567",), v.CELULAR_INVALIDO),
    (v.celular, ("099 123 4567",), v.CELULAR_INVALIDO),
    # 5. Contraseña
    (v.contrasena, ("Uleam2026",), None),
    (v.contrasena, ("A1" + "a" * 70,), None),
    (v.contrasena, ("Ab1",), v.CONTRASENA_INVALIDA),
    (v.contrasena, ("uleam2026",), v.CONTRASENA_INVALIDA),
    (v.contrasena, ("ULEAM2026",), v.CONTRASENA_INVALIDA),
    (v.contrasena, ("UleamSegura",), v.CONTRASENA_INVALIDA),
    (v.contrasena, ("A1" + "a" * 71,), v.CONTRASENA_INVALIDA),
    # 6. Fecha de cierre (hoy = 2026-12-15)
    (v.fecha_cierre, ("2026-12-15", HOY), None),
    (v.fecha_cierre, ("2027-01-31", HOY), None),
    (v.fecha_cierre, ("2026-12-14", HOY), v.FECHA_CIERRE_INVALIDA),
    (v.fecha_cierre, ("2027-02-30", HOY), v.FECHA_CIERRE_INVALIDA),
    (v.fecha_cierre, ("15/12/2026", HOY), v.FECHA_CIERRE_INVALIDA),
    (v.fecha_cierre, ("20271231", HOY), v.FECHA_CIERRE_INVALIDA),
    # 7. Fecha de nacimiento (hoy = 2026-12-15)
    (v.fecha_nacimiento, ("2008-12-15", HOY), None),
    (v.fecha_nacimiento, ("1999-05-20", HOY), None),
    (v.fecha_nacimiento, ("1925-12-16", HOY), None),
    (v.fecha_nacimiento, ("2008-12-16", HOY), v.FECHA_NACIMIENTO_INVALIDA),
    (v.fecha_nacimiento, ("1925-12-15", HOY), v.FECHA_NACIMIENTO_INVALIDA),
    (v.fecha_nacimiento, ("2027-01-01", HOY), v.FECHA_NACIMIENTO_INVALIDA),
    (v.fecha_nacimiento, ("1999-02-29", HOY), v.FECHA_NACIMIENTO_INVALIDA),
    (v.fecha_nacimiento, ("1999/05/20", HOY), v.FECHA_NACIMIENTO_INVALIDA),
    # 8. Monto
    (v.monto, (0,), None),
    (v.monto, (1500,), None),
    (v.monto, (1200.5,), None),
    (v.monto, ("1200.50",), None),
    (v.monto, (100000,), None),
    (v.monto, (Decimal("2500.75"),), None),
    (v.monto, (-1,), v.MONTO_INVALIDO),
    (v.monto, (100000.01,), v.MONTO_INVALIDO),
    (v.monto, (10.555,), v.MONTO_INVALIDO),
    (v.monto, ("1e3",), v.MONTO_INVALIDO),
    (v.monto, ("1,50",), v.MONTO_INVALIDO),
    (v.monto, ("abc",), v.MONTO_INVALIDO),
    (v.monto, (True,), v.MONTO_INVALIDO),
    (v.monto, (None,), v.MONTO_INVALIDO),
    # 8b. Rango salarial
    (v.rango_salarial, (800, 1200), None),
    (v.rango_salarial, (1000, 1000), None),
    (v.rango_salarial, (1500, 1000), v.RANGO_SALARIAL_INVALIDO),
    (v.rango_salarial, (-1, 1000), v.MONTO_INVALIDO),
    # 9. Archivo PDF
    (v.archivo_pdf, ("hoja_de_vida.pdf", "application/pdf", 245760), None),
    (v.archivo_pdf, ("CV-2026.PDF", "application/pdf", 5242880), None),
    (
        v.archivo_pdf,
        (
            "hoja_de_vida.docx",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            245760,
        ),
        v.ARCHIVO_PDF_INVALIDO,
    ),
    (v.archivo_pdf, ("hoja_de_vida.pdf", "image/png", 245760), v.ARCHIVO_PDF_INVALIDO),
    (v.archivo_pdf, ("hoja_de_vida.pdf", "application/pdf", 5242881), v.ARCHIVO_PDF_INVALIDO),
    (v.archivo_pdf, ("hoja_de_vida.pdf", "application/pdf", 0), v.ARCHIVO_PDF_INVALIDO),
    # 10. URL
    (v.url, ("https://www.uleam.edu.ec",), None),
    (v.url, ("http://empresa.com.ec/empleos?id=10",), None),
    (v.url, ("www.uleam.edu.ec",), v.URL_INVALIDA),
    (v.url, ("ftp://uleam.edu.ec",), v.URL_INVALIDA),
    (v.url, ("https://localhost",), v.URL_INVALIDA),
    (v.url, ("https://uleam edu.ec",), v.URL_INVALIDA),
    (v.url, ("https://" + "a" * 2040 + ".ec",), v.URL_INVALIDA),
    # 11. Consentimiento
    (v.consentimiento, (True, "terminos", "1.0"), None),
    (v.consentimiento, (True, "privacidad", "2026-01"), None),
    (v.consentimiento, ("true", "terminos", "1.0"), v.CONSENTIMIENTO_INVALIDO),
    (v.consentimiento, (False, "terminos", "1.0"), v.CONSENTIMIENTO_INVALIDO),
    (v.consentimiento, (True, "cookies", "1.0"), v.CONSENTIMIENTO_INVALIDO),
    (v.consentimiento, (True, "privacidad", "   "), v.CONSENTIMIENTO_INVALIDO),
    # 12. Texto (título 5-120, descripción 20-5000)
    (v.texto, ("Analista de datos", *TITULO), None),
    (v.texto, ("x" * 120, *TITULO), None),
    (v.texto, ("Chef", *TITULO), "El texto debe tener entre 5 y 120 caracteres."),
    (v.texto, ("   Chef   ", *TITULO), "El texto debe tener entre 5 y 120 caracteres."),
    (v.texto, ("x" * 121, *TITULO), "El texto debe tener entre 5 y 120 caracteres."),
    (
        v.texto,
        ("Buscamos estudiante de último año de Ingeniería en Software.", *DESCRIPCION),
        None,
    ),
    (v.texto, ("Trabajo remoto", *DESCRIPCION), "El texto debe tener entre 20 y 5000 caracteres."),
]


@pytest.mark.parametrize(
    ("regla", "args", "esperado"),
    CASOS,
    ids=[f"{regla.__name__}-{i}" for i, (regla, _, _) in enumerate(CASOS)],
)
def test_regla(regla, args, esperado) -> None:
    assert regla(*args) == esperado


# Los mensajes son contrato con el frontend: deben coincidir letra por letra con el documento.
@pytest.mark.parametrize(
    ("mensaje", "texto_docs"),
    [
        (v.CEDULA_INVALIDA, "Ingresa una cédula ecuatoriana válida de 10 dígitos."),
        (v.RUC_INVALIDO, "Ingresa un RUC ecuatoriano válido de 13 dígitos."),
        (
            v.CORREO_INVALIDO,
            "Ingresa un correo electrónico válido, por ejemplo nombre@uleam.edu.ec.",
        ),
        (v.CELULAR_INVALIDO, "Ingresa un número de celular de 10 dígitos que empiece con 09."),
        (
            v.CONTRASENA_INVALIDA,
            "La contraseña debe tener entre 8 y 72 caracteres e incluir al menos "
            "una mayúscula, una minúscula y un número.",
        ),
        (
            v.FECHA_CIERRE_INVALIDA,
            "Ingresa una fecha de cierre válida (AAAA-MM-DD) que no sea anterior a hoy.",
        ),
        (
            v.FECHA_NACIMIENTO_INVALIDA,
            "Ingresa una fecha de nacimiento válida (AAAA-MM-DD); "
            "debes tener entre 18 y 100 años.",
        ),
        (v.MONTO_INVALIDO, "Ingresa un monto entre 0 y 100000 con máximo 2 decimales."),
        (
            v.RANGO_SALARIAL_INVALIDO,
            "El salario mínimo no puede ser mayor que el salario máximo.",
        ),
        (v.ARCHIVO_PDF_INVALIDO, "Sube un archivo PDF de máximo 5 MB."),
        (v.URL_INVALIDA, "Ingresa una URL válida que empiece con http:// o https://."),
        (
            v.CONSENTIMIENTO_INVALIDO,
            "Debes aceptar los términos y condiciones y la política de privacidad "
            "para continuar.",
        ),
        (v.TEXTO_INVALIDO, "El texto debe tener entre {minimo} y {maximo} caracteres."),
    ],
)
def test_mensaje_coincide_con_docs(mensaje: str, texto_docs: str) -> None:
    assert mensaje == texto_docs
