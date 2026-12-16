# Validaciones

Este documento es la única fuente de verdad de las reglas de validación de la plataforma.

- **Python (API):** `api/app/validators.py`, probado en `api/tests/test_validators.py`.
- **JavaScript (frontend):** debe implementar las mismas reglas, usar los mismos mensajes (letra por letra) y probarse con los mismos ejemplos de este documento.

Cada regla devuelve el mensaje de error en español, o nada (`None` en Python, `null` en JavaScript) si el valor es válido. Hay un solo mensaje por regla.

Si cambias una regla, un ejemplo o un mensaje, cámbialo aquí, en Python y en JavaScript a la vez.

## Convenciones comunes

- Los dígitos se validan como `0-9` (ASCII). Las cédulas, RUC y celulares no se recortan: un espacio los vuelve inválidos.
- "Caracteres" significa puntos de código Unicode. En Python es `len(valor)`; en JavaScript usa `[...valor].length`, no `valor.length`.
- Los ejemplos están escritos en notación neutral: `true`/`false` y `null` equivalen a `True`/`False` y `None` en Python.
- Para las fechas, "hoy" es un parámetro (`today`). Los ejemplos usan **hoy = 2026-12-15**.

## 1. Cédula ecuatoriana

Función: `cedula(valor)`

- Exactamente 10 dígitos.
- Provincia (dos primeros dígitos): `01` a `24`, o `30` (ecuatorianos en el exterior).
- Tercer dígito: `0` a `5` (persona natural).
- Dígito verificador por módulo 10: multiplica los 9 primeros dígitos por los coeficientes `2,1,2,1,2,1,2,1,2`; si un producto es mayor que 9, réstale 9; suma todo. El verificador es `(10 - suma % 10) % 10` y debe ser igual al décimo dígito.

Mensaje: `Ingresa una cédula ecuatoriana válida de 10 dígitos.`

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `"1710034065"` | Válido | Pichincha, verificador 5 |
| `"1312345679"` | Válido | Manabí, verificador 9 |
| `"0912345675"` | Válido | Guayas, verificador 5 |
| `"171003406"` | Inválido | 9 dígitos |
| `"17100340AB"` | Inválido | Contiene letras |
| `"2510034065"` | Inválido | Provincia 25 no existe (verificador correcto) |
| `"1760034064"` | Inválido | Tercer dígito 6 (verificador correcto) |
| `"1710034064"` | Inválido | Verificador incorrecto (debía ser 5) |

## 2. RUC

Función: `ruc(valor)`

- Exactamente 13 dígitos.
- Provincia (dos primeros dígitos): igual que la cédula.
- Los tres últimos dígitos (establecimiento) no pueden ser `000`.
- Según el tercer dígito:
  - `0` a `5` (persona natural): los 10 primeros dígitos deben ser una cédula válida.
  - `6` (entidad pública) o `9` (sociedad privada): se acepta sin verificar el dígito verificador, porque el SRI ya no garantiza que los RUC nuevos lo cumplan.
  - `7` u `8`: inválido.

Mensaje: `Ingresa un RUC ecuatoriano válido de 13 dígitos.`

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `"1710034065001"` | Válido | Persona natural con cédula válida |
| `"1360012340001"` | Válido | Entidad pública (tercer dígito 6) |
| `"1790012345001"` | Válido | Sociedad privada (tercer dígito 9) |
| `"171003406500"` | Inválido | 12 dígitos |
| `"1710034065000"` | Inválido | Establecimiento `000` |
| `"1710034064001"` | Inválido | La cédula base es inválida |
| `"1770012345001"` | Inválido | Tercer dígito 7 |
| `"2590012345001"` | Inválido | Provincia 25 no existe |

## 3. Correo electrónico

Función: `correo(valor)`

- Se recortan los espacios al inicio y al final antes de validar.
- Máximo 254 caracteres.
- Debe cumplir `^[^\s@]+@[^\s@]+\.[^\s@]{2,}$`.

Mensaje: `Ingresa un correo electrónico válido, por ejemplo nombre@uleam.edu.ec.`

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `"estudiante@uleam.edu.ec"` | Válido | |
| `"  ana.perez@gmail.com  "` | Válido | Los espacios externos se recortan |
| `"ana.perez@"` | Inválido | Falta el dominio |
| `"ana perez@gmail.com"` | Inválido | Espacio interno |
| `"ana@gmail.c"` | Inválido | Dominio final de 1 carácter |
| `"a"` repetido 245 veces + `"@uleam.edu.ec"` | Inválido | 258 caracteres |

## 4. Celular

Función: `celular(valor)`

- Celular ecuatoriano: exactamente 10 dígitos que empiezan con `09` (`^09[0-9]{8}$`).
- No se acepta el formato internacional `+593`.

Mensaje: `Ingresa un número de celular de 10 dígitos que empiece con 09.`

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `"0991234567"` | Válido | |
| `"0987654321"` | Válido | |
| `"991234567"` | Inválido | Falta el 0 inicial |
| `"+593991234567"` | Inválido | Formato internacional |
| `"0221234567"` | Inválido | Teléfono fijo (no empieza con 09) |
| `"099 123 4567"` | Inválido | Contiene espacios |

## 5. Contraseña

Función: `contrasena(valor)`

- Entre 8 y 72 caracteres.
- Al menos una mayúscula `A-Z`, una minúscula `a-z` y un número `0-9`. Se permiten otros caracteres (tildes, ñ, símbolos), pero no cuentan para estos requisitos.

Mensaje: `La contraseña debe tener entre 8 y 72 caracteres e incluir al menos una mayúscula, una minúscula y un número.`

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `"Uleam2026"` | Válido | |
| `"A1"` + `"a"` repetido 70 veces | Válido | 72 caracteres (límite) |
| `"Ab1"` | Inválido | Muy corta |
| `"uleam2026"` | Inválido | Sin mayúscula |
| `"ULEAM2026"` | Inválido | Sin minúscula |
| `"UleamSegura"` | Inválido | Sin número |
| `"A1"` + `"a"` repetido 71 veces | Inválido | 73 caracteres |

## 6. Fecha de cierre de vacante

Función: `fecha_cierre(valor, today)`

- Texto con formato exacto `AAAA-MM-DD` que sea una fecha real.
- No puede ser anterior a `today` (hoy es válido).

Mensaje: `Ingresa una fecha de cierre válida (AAAA-MM-DD) que no sea anterior a hoy.`

Hoy = 2026-12-15.

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `"2026-12-15"` | Válido | Es hoy |
| `"2027-01-31"` | Válido | |
| `"2026-12-14"` | Inválido | Es ayer |
| `"2027-02-30"` | Inválido | La fecha no existe |
| `"15/12/2026"` | Inválido | Formato incorrecto |
| `"20271231"` | Inválido | Formato sin guiones |

## 7. Fecha de nacimiento

Función: `fecha_nacimiento(valor, today)`

- Texto con formato exacto `AAAA-MM-DD` que sea una fecha real.
- La persona debe tener entre 18 y 100 años cumplidos al día `today` (ambos incluidos).

Mensaje: `Ingresa una fecha de nacimiento válida (AAAA-MM-DD); debes tener entre 18 y 100 años.`

Hoy = 2026-12-15.

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `"2008-12-15"` | Válido | Cumple 18 hoy |
| `"1999-05-20"` | Válido | 27 años |
| `"1925-12-16"` | Válido | 100 años |
| `"2008-12-16"` | Inválido | 17 años (cumple 18 mañana) |
| `"1925-12-15"` | Inválido | 101 años |
| `"2027-01-01"` | Inválido | Fecha futura |
| `"1999-02-29"` | Inválido | 1999 no es bisiesto |
| `"1999/05/20"` | Inválido | Formato incorrecto |

## 8. Monto (salario)

Función: `monto(valor)`

- Número o texto numérico. Un texto solo puede tener dígitos y, opcionalmente, un punto decimal (`^[0-9]+(\.[0-9]+)?$`): sin signo, sin comas, sin notación científica.
- Entre 0 y 100000 (ambos incluidos).
- Máximo 2 decimales (`1.50` y `1.5` son válidos; `10.555` no).
- Booleanos y `null` son inválidos.

Mensaje: `Ingresa un monto entre 0 y 100000 con máximo 2 decimales.`

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `0` | Válido | Límite inferior |
| `1500` | Válido | |
| `1200.5` | Válido | |
| `"1200.50"` | Válido | Texto numérico |
| `100000` | Válido | Límite superior |
| `Decimal("2500.75")` | Válido | Solo Python |
| `-1` | Inválido | Negativo |
| `100000.01` | Inválido | Supera el máximo |
| `10.555` | Inválido | 3 decimales |
| `"1e3"` | Inválido | Notación científica |
| `"1,50"` | Inválido | Coma decimal |
| `"abc"` | Inválido | No es numérico |
| `true` | Inválido | Booleano |
| `null` | Inválido | Vacío |

### 8b. Rango salarial

Función: `rango_salarial(minimo, maximo)`

- Primero aplica la regla de monto a cada valor; si alguno falla, devuelve el mensaje de monto.
- Luego exige `minimo <= maximo`.

Mensaje: `El salario mínimo no puede ser mayor que el salario máximo.`

| Mínimo | Máximo | Resultado | Mensaje |
| --- | --- | --- | --- |
| `800` | `1200` | Válido | |
| `1000` | `1000` | Válido | |
| `1500` | `1000` | Inválido | El de rango salarial |
| `-1` | `1000` | Inválido | El de monto |

## 9. Archivo PDF (hoja de vida)

Función: `archivo_pdf(nombre, tipo_mime, tamano_bytes)`

- El nombre termina en `.pdf` (sin importar mayúsculas).
- El tipo MIME es exactamente `application/pdf`.
- El tamaño es un entero mayor que 0 y como máximo 5242880 bytes (5 MB, el mismo límite del bucket de Supabase).

Mensaje: `Sube un archivo PDF de máximo 5 MB.`

| Nombre | Tipo MIME | Bytes | Resultado | Motivo |
| --- | --- | --- | --- | --- |
| `"hoja_de_vida.pdf"` | `"application/pdf"` | `245760` | Válido | |
| `"CV-2026.PDF"` | `"application/pdf"` | `5242880` | Válido | Extensión en mayúsculas, 5 MB exactos |
| `"hoja_de_vida.docx"` | `"application/vnd.openxmlformats-officedocument.wordprocessingml.document"` | `245760` | Inválido | No es PDF |
| `"hoja_de_vida.pdf"` | `"image/png"` | `245760` | Inválido | Tipo MIME incorrecto |
| `"hoja_de_vida.pdf"` | `"application/pdf"` | `5242881` | Inválido | Supera 5 MB |
| `"hoja_de_vida.pdf"` | `"application/pdf"` | `0` | Inválido | Archivo vacío |

## 10. URL

Función: `url(valor)`

- Esquema `http` o `https`.
- El host contiene al menos un punto.
- Sin espacios y como máximo 2048 caracteres.

Mensaje: `Ingresa una URL válida que empiece con http:// o https://.`

| Valor | Resultado | Motivo |
| --- | --- | --- |
| `"https://www.uleam.edu.ec"` | Válido | |
| `"http://empresa.com.ec/empleos?id=10"` | Válido | |
| `"www.uleam.edu.ec"` | Inválido | Sin esquema |
| `"ftp://uleam.edu.ec"` | Inválido | Esquema no permitido |
| `"https://localhost"` | Inválido | Host sin punto |
| `"https://uleam edu.ec"` | Inválido | Contiene espacio |
| `"https://"` + `"a"` repetido 2040 veces + `".ec"` | Inválido | 2051 caracteres |

## 11. Consentimiento

Función: `consentimiento(aceptado, documento, version)`

- `aceptado` es exactamente el booleano `true` (un texto `"true"` no sirve).
- `documento` es `"terminos"` o `"privacidad"`.
- `version` es un texto que no queda vacío después de recortar espacios.

Mensaje: `Debes aceptar los términos y condiciones y la política de privacidad para continuar.`

| Aceptado | Documento | Versión | Resultado | Motivo |
| --- | --- | --- | --- | --- |
| `true` | `"terminos"` | `"1.0"` | Válido | |
| `true` | `"privacidad"` | `"2026-01"` | Válido | |
| `"true"` | `"terminos"` | `"1.0"` | Inválido | Texto, no booleano |
| `false` | `"terminos"` | `"1.0"` | Inválido | No aceptado |
| `true` | `"cookies"` | `"1.0"` | Inválido | Documento desconocido |
| `true` | `"privacidad"` | `"   "` | Inválido | Versión vacía |

## 12. Texto con longitud

Función: `texto(valor, minimo, maximo)`

- Se recortan los espacios al inicio y al final; la longitud resultante debe estar entre `minimo` y `maximo` (ambos incluidos).
- Uso actual: título de vacante 5 a 120 caracteres; descripción de vacante 20 a 5000 caracteres.

Mensaje (plantilla): `El texto debe tener entre {minimo} y {maximo} caracteres.`

| Valor | Mínimo | Máximo | Resultado | Mensaje |
| --- | --- | --- | --- | --- |
| `"Analista de datos"` | 5 | 120 | Válido | |
| `"x"` repetido 120 veces | 5 | 120 | Válido | |
| `"Chef"` | 5 | 120 | Inválido | `El texto debe tener entre 5 y 120 caracteres.` |
| `"   Chef   "` | 5 | 120 | Inválido | `El texto debe tener entre 5 y 120 caracteres.` |
| `"x"` repetido 121 veces | 5 | 120 | Inválido | `El texto debe tener entre 5 y 120 caracteres.` |
| `"Buscamos estudiante de último año de Ingeniería en Software."` | 20 | 5000 | Válido | |
| `"Trabajo remoto"` | 20 | 5000 | Inválido | `El texto debe tener entre 20 y 5000 caracteres.` |
