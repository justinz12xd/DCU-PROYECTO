# Plataforma de Empleo ULEAM

Prototipo funcional de la Plataforma Integral de Empleo y Centro de Negocios ULEAM, para IS-701 Diseño Centrado en el Usuario (7.º A, 2026-2). Cubre la Etapa 1 del Modelo de Gestión: registro, verificación de empresa, perfil con hoja de vida, y vacantes con postulación y seguimiento. Los datos son ficticios. El servicio básico de perfil, hoja de vida y postulación es gratuito para el graduado.

Prototipo publicado: https://plataforma-empleo-web.vercel.app/

Demo de los tres roles, sin instalar nada: https://plataforma-empleo-web.vercel.app/demo/index.html

## Integrantes

El plan de trabajo del 15 de diciembre de 2026 nombra a seis personas. La rúbrica pide commits propios de cada integrante.

| Persona | Rol | Entrega |
| --- | --- | --- |
| Pacheco | Frontend | Sistema visual, landing, validaciones en el navegador, F3 y F4 del candidato |
| Derliz | Frontend | Portal React, F1, F2 y pantallas de empresa y administración |
| Justin | Backend e infraestructura | Repositorio, Supabase, Vercel y tag |
| Jeremy | Backend | Esquema, RLS, validaciones en Python y API de F4 |
| Cesar | Documentación | Informes 2, 6 y 7, README, textos legales y guion |
| Tyronne | Documentación | Entregable 3, informes 4 y 5, datos semilla y casos de prueba |

## Cuentas de prueba

La demo guarda los cambios solo en el navegador. La contraseña de estas cuentas ya está en el código público de la demo. No son personas reales.

| Rol | Correo | Contraseña | Para qué |
| --- | --- | --- | --- |
| Candidata | `valeria@example.org` | `UleamDemo1!` | Perfil, hoja de vida y postulación |
| Empresa aprobada | `equipo@example.org` | `UleamDemo1!` | Publicar y mover postulaciones |
| Empresa pendiente | `mar@example.org` | `UleamDemo1!` | No puede publicar |
| Empresa rechazada | `brisa@example.org` | `UleamDemo1!` | Ve el motivo y puede corregir |
| Administración | `admin@example.org` | `UleamDemo1!` | Verificar, moderar e indicadores |

También se entra con los botones de rol, sin escribir la contraseña. Las cuentas `candidato@example.com`, `empresa@example.com` y `administrador@example.com` del portal contra Supabase no llevan la contraseña en el repositorio.

## Tecnologías

React y Vite en `/web`, FastAPI en `/api`, Supabase para datos, autenticación y archivos, Vercel para la página y la API. La hoja de vida PDF se genera en el navegador. El detalle de infraestructura queda más abajo, en las notas de Justin.

## Trazabilidad

| Flujo | Qué hace el prototipo | Modelo de Gestión |
| --- | --- | --- |
| F1. Registro y acceso | Cuenta por tipo, verificación de correo simulada, ingreso, salida, términos y privacidad v1.0 sin casillas marcadas | Anexo A.2. Usuarios, roles y permisos |
| F2. Empresa y verificación | Datos, documentos, estados Pendiente, Aprobada y Rechazada. No publica hasta estar Aprobada. Plazo comunicado: 48 horas laborables | Anexo A.3. Fase 4 del SOP |
| F3. Perfil y hoja de vida | Competencias, certificado PDF de hasta 5 MB y hoja de vida estandarizada | Perfiles de candidatos. Sección 10.2 |
| F4. Vacantes y seguimiento | Publicar, buscar, filtrar, postular, estados del proceso, moderación e indicadores | Vacantes, postulaciones y ATS, administración. Sección 10.3 |
| Adicional | Directorio de empresas aprobadas e inscripción a ferias | Etapas 2 a 4 |

Las reglas del Anexo A.1 (cédula, RUC, correo, celular, contraseña, fechas, montos, PDF, URL y consentimiento) están en `docs/validaciones.md`. El registro del portal pide contraseña de 10 caracteres con mayúscula, minúscula, número y símbolo. La API, en el mismo documento, acepta desde 8 caracteres y no exige símbolo. El informe 7 deja esa unificación como mejora pendiente.

## Cómo abrirlo en local

Hace falta Node 22.12 o posterior.

```bash
cd web
npm ci
npm run dev
```

Se abre en http://localhost:5173. La demo también abre el archivo `web/public/demo/index.html` sin variables. Para el portal contra Supabase hacen falta `web/.env.local` con `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_API_URL`. La clave de servicio no va al navegador ni a git.

## Declaración de uso de IA

En el diseño, el código, las fotografías sintéticas de la portada y esta documentación se usaron herramientas de IA (Cursor, Grok y Claude). Las fotos de `web/public/areas` y `campus.webp` son sintéticas. Los nombres de la demo y las personas del informe 2 son ficticios. El equipo puede explicar lo que entrega. La encuesta de cinco participantes del informe 2 está redactada y todavía no tiene respuestas tabuladas. No se inventaron esas respuestas.

## Informes

Cesar deja en `/docs` los PDF de los informes 2, 6 y 7, más los textos legales, el guion y la encuesta. Tyronne deja el entregable 3 y los informes 4 y 5. El índice está en `docs/README.md`.

---

## Notas de infraestructura

Este corte, debajo de la línea, es el carril de Justin: repositorio, Supabase (auth, archivos, trigger y consentimientos) y la API de salud y de estado de empresas.

Derliz y Pacheco siguen en `/web`. Jeremy completa el esquema, las validaciones y la API de vacantes. Cesar y Tyronne completan `/docs`.

## Desvío respecto del plan de la materia

El enunciado pide FastAPI con Mangum en AWS Lambda y `api/deploy.sh`. Aquí la API es el mismo FastAPI, empaquetada con `api/Dockerfile.vercel` y desplegada como contenedor de Vercel. No hace falta AWS ni el empaquetado `manylinux`.

La app no depende de Mangum. Si el docente exige Lambda, se agrega el adaptador sin reescribir las rutas.

Supabase sigue siendo la base de datos, la autenticación y los archivos. Vercel no lo reemplaza.

## Estructura

```text
/web        proyecto de Vercel del frontend (Root Directory web)
/api        FastAPI y Dockerfile.vercel (Root Directory api)
/supabase   migración de Justin y el contrato que debe cumplir Jeremy
/docs       informes en PDF
```

## Ramas y commits

Justin trabaja en la rama `justin`. `main` recibe el merge de la Puerta 0.

Cada commit usa `tipo: mensaje`. Tipos de este carril: `infra`, `api`, `db`. Ejemplo: `api: expone el cambio de estado de la empresa`.

## Variables

Están nombradas en `.env.example`, sin valores.

| Variable | Dónde vive |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` | Proyecto de Vercel con raíz `web`. Son públicas. La protección es RLS. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_ORIGINS` | Proyecto de Vercel con raíz `api`. La clave de servicio no va al front ni al historial. |
| `TEST_USER_PASSWORD` | Solo en la máquina de Justin, para el script de usuarios. |

`ALLOWED_ORIGINS` es una lista separada por comas. En local alcanza con `http://localhost:5173`. En el despliegue se agrega el dominio HTTPS del front.

## Supabase

El CLI está en el repo, no instalado a nivel global. La versión queda fijada en `package.json` (`supabase` 3.6.0). Desde la raíz:

```bash
npm install
npx supabase
```

`supabase init` creó `supabase/config.jsonc`. El directorio ya está enlazado al proyecto de nube `plataforma-empleo-uleam` (`us-east-1`): https://supabase.com/dashboard/project/uevfyglamtyhvpkchwvn

Ese enlace vive en `supabase/.temp` y no se versiona. La cuenta también tiene `devquest`; este repo no apunta ahí.

En el CLI v3 los comandos de base van al stack local salvo que pidas la nube. Para subir migraciones al proyecto enlazado:

```bash
npx supabase db push --remote --yes
```

No lo corras dos veces a mano si ya está aplicada: el historial remoto la marca como hecha. La migración crea el mínimo de `profiles` y `companies`. Jeremy agrega columnas con valor por defecto y no recrea esas tablas.

"Confirm email" está desactivado en el proyecto de nube. El cambio se hizo con `config push` sobre un archivo que solo declaraba `auth.email.enable_confirmations`. Un `config push` del `config.jsonc` completo cambiaría también la URL del sitio, el MFA y el pooler, así que no se usa.

La URL pública del API es `https://uevfyglamtyhvpkchwvn.supabase.co`. La anon key y la clave de servicio se copian del dashboard a `.env`, por privado. La contraseña de Postgres ya está en `.env` como `SUPABASE_DB_PASSWORD`.

El trigger crea el perfil al registrarse. Del navegador solo se aceptan los roles `candidato` y `empresa`. `administrador` solo entra si el script lo escribe en `app_metadata` con la clave de servicio.

Los archivos van directo del navegador a Storage. La API no los recibe.

- `certificados` y `documentos-empresa`: privados, solo PDF, máximo 5 MB, ruta `{user_id}/{archivo}.pdf`.
- `imagenes`: público, JPG, PNG o WebP, máximo 2 MB. Foto en `perfiles/{user_id}/`, logo en `empresas/{user_id}/` y afiche en `vacantes/{user_id}/`. El logo y el afiche los sube solo el rol `empresa`.

## API

- `GET /health` lee `consents` con la clave de servicio. Responde `{"status":"ok","supabase":"ok"}` o 503.
- `PATCH /companies/{id}/status` con `Authorization: Bearer <access token>` y cuerpo `{"status":"Pendiente"|"Aprobada"|"Rechazada"}`. Solo un perfil `administrador`. Si la empresa no existe, 404. Un trigger impide que el navegador cree la empresa ya `Aprobada` o cambie `status` por su cuenta.

El contrato sale en `/openapi.json` para Derliz. Publicar vacantes, el ATS y las métricas los agrega Jeremy. La política que niega el `insert` de `vacancies` desde el navegador está en `supabase/README.md`, para que la copie en su migración.

## Usuarios de prueba

`scripts/create_test_users.py` no se versiona. Crea `candidato@example.com`, `empresa@example.com` y `administrador@example.com`.

```bash
set -a && source .env && set +a
python scripts/create_test_users.py
```

La contraseña es `TEST_USER_PASSWORD`. Se comparte por privado para que Cesar la ponga en el README de la entrega, no en un commit.

## Dos proyectos de Vercel

Mismo repositorio, dos proyectos:

1. Front. Root Directory `web`. Variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_API_URL`. El código lo sube Derliz.
2. API. Root Directory `api`. Vercel detecta `Dockerfile.vercel`. Si ofrece el runtime de Python, elegir Container. Variables `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `ALLOWED_ORIGINS` (el dominio del front y `http://localhost:5173`).

La URL del proyecto API se copia en `VITE_API_URL` y se vuelve a desplegar el front.

Puerta 0, del lado de Justin: `GET https://<api>/health` responde leyendo Supabase. El inicio de sesión desde la URL del front depende de la app de Derliz.

## Local y pruebas

```bash
cd api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
pytest
set -a && source ../.env && set +a
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
