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
