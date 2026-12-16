# API

Contenedor de Vercel (Root Directory `api`). El contexto del desvío respecto de AWS, las variables y los dos proyectos están en el README de la raíz.

Local:

```bash
cd api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
set -a && source ../.env && set +a
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

`GET /health` y `PATCH /companies/{id}/status` quedan en `/openapi.json`.

## F4: vacantes, ATS, métricas y moderación (Jeremy)

El contrato completo está en `/openapi.json` y en `/docs` (Swagger). Todas las rutas piden `Authorization: Bearer <session.access_token>`.

| Ruta | Rol | Cuerpo | Respuestas |
| --- | --- | --- | --- |
| `POST /vacancies` | empresa Aprobada | `title`, `description`, `city`, `modality` (`Presencial`, `Remoto`, `Híbrido`), `area`, `salary_min`, `salary_max`, `closes_on` (`AAAA-MM-DD`) | 201 vacante creada; 403 sin empresa o no Aprobada; 422 `{"detail": {"campo": "mensaje"}}` |
| `PATCH /applications/{id}/status` | empresa dueña de la vacante | `{"status": "En revisión"}` | 200; 403; 404; 409 transición inválida o cambio simultáneo |
| `PATCH /vacancies/{id}/status` | administrador | `{"status": "Retirada"}` o `"Publicada"` | 200; 403; 404 |
| `GET /admin/metrics` | administrador | | 200 con conteos por rol y por estado (los estados sin filas valen 0) |

ATS: `Enviada` → `En revisión` → `Entrevista` → `Aceptada`. Desde cualquier estado no final se puede pasar a `Rechazada`. `Aceptada` y `Rechazada` son finales.

Llamada desde el front:

```js
const { data: { session } } = await supabase.auth.getSession();

const res = await fetch(`${import.meta.env.VITE_API_URL}/vacancies`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    title: "Desarrollador junior",
    description: "Desarrollo web con React y FastAPI en un equipo pequeño.",
    city: "Manta",
    modality: "Híbrido",
    salary_min: 600,
    salary_max: 900,
    closes_on: "2026-12-31",
  }),
});

if (res.status === 422) {
  const { detail } = await res.json(); // { title: "El texto debe tener entre 5 y 120 caracteres." }
}
```

Lo que va directo a Supabase (RLS ya lo permite):

```js
// Buscar vacantes (candidato): solo devuelve las Publicadas.
supabase.from("vacancies")
  .select("id, title, city, modality, area, salary_min, salary_max, closes_on, companies(legal_name)")
  .ilike("title", `%${texto}%`)
  .eq("modality", "Remoto");

// Postular: el estado queda Enviada.
supabase.from("applications").insert({ vacancy_id, message });

// Mis postulaciones.
supabase.from("applications").select("id, status, created_at, vacancies(title, companies(legal_name))");

// Postulantes de una vacante (empresa): dos consultas, porque profiles solo lo ve su dueño.
const { data: apps } = await supabase.from("applications")
  .select("id, status, candidate_id, created_at").eq("vacancy_id", vacancyId);
supabase.from("candidate_profiles").select("*").in("user_id", apps.map((a) => a.candidate_id));
```

Las validaciones de los formularios y sus mensajes están en `docs/validaciones.md`.
