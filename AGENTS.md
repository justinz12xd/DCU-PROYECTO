## Learned User Preferences

- Responder en español.
- Trabajar solo el carril de Justin. El esquema, RLS, seed, validadores y rutas F4 son de Jeremy; el frontend es de Derliz y Pacheco.
- Desplegar la API como contenedor de Vercel desde `api/Dockerfile.vercel`, no como AWS Lambda/Mangum.
- No hacer `config push` del `supabase/config.jsonc` completo.
- No usar la cuenta de GitHub BryanP26 para este repo.
- Hacer commit solo cuando el usuario lo pide, con el formato `tipo: mensaje` (`infra`, `api`, `db`).
- La clave de servicio no va a git ni al frontend. `scripts/create_test_users.py` permanece en `.gitignore`.

## Learned Workspace Facts

- IS-701 Plataforma de Empleo ULEAM. Justin cubre FastAPI (`GET /health` y `PATCH /companies/{id}/status`), Supabase y el despliegue. Jeremy cubre el esquema, RLS, seed, validadores y rutas F4. El frontend es de Derliz y Pacheco.
- Proyecto de Supabase `plataforma-empleo-uleam`, ref `uevfyglamtyhvpkchwvn`, región `us-east-1`. No tocar el proyecto `devquest`.
- Repositorio de GitHub `justinz12xd/DCU-PROYECTO`.
- Vercel scope `justinz12xds-projects`. API: proyecto `plataforma-empleo-api`, raíz `api`. Web: proyecto `plataforma-empleo-web`, raíz `web`.
