# Supabase

El directorio local está enlazado, con el CLI del repo, al proyecto `plataforma-empleo-uleam` en East US (`us-east-1`).

```bash
npm install
npx supabase db push --remote --yes
```

La URL y la anon key se comparten por privado. La clave de servicio solo va a las variables del proyecto de Vercel cuya raíz es `api`. "Confirm email" ya está desactivado en el proyecto de nube.

## Orden

[migrations/20261215210000_f1_trigger_consents_storage.sql](migrations/20261215210000_f1_trigger_consents_storage.sql) crea el mínimo de `profiles` y `companies`, `consents`, el trigger del perfil, los buckets privados y los triggers de estado. Jeremy no vuelve a crear esas dos tablas: agrega columnas con valor por defecto. El trigger de Justin inserta solo `id` y `role`. Si una columna nueva es `not null` y no tiene default, el registro se rompe.

Al insertar desde el navegador, el estado queda `Pendiente` aunque el cliente mande `Aprobada`. Cambiar `status` después solo lo logra la clave de servicio, que es la que usa `PATCH /companies/{id}/status`. Derliz puede seguir editando el resto de columnas de la empresa si Jeremy se lo permite con RLS.

## Registro y rol

Derliz manda el rol en el alta pública:

```js
supabase.auth.signUp({
  email,
  password,
  options: { data: { role: "candidato" } }, // o "empresa"
})
```

Ese dato cae en `raw_user_meta_data`. Si alguien pide `administrador` desde el navegador, el trigger lo deja como `candidato`. El administrador de prueba se crea con la clave de servicio, escribiendo el rol en `raw_app_meta_data`.

Consentimiento, una fila por usuario, documento y versión:

```js
supabase.from("consents").insert({
  user_id: session.user.id,
  documento: "terminos", // o "privacidad"
  version: "1.0",
})
```

## Archivos

El navegador sube el archivo directo a Storage. La API no lo recibe.

- Certificados del candidato: bucket privado `certificados`, `{user_id}/{archivo}.pdf`, máximo 5 MB.
- Documentos de la empresa: bucket privado `documentos-empresa`, `{user_id}/{archivo}.pdf`, máximo 5 MB.
- Foto, logo y afiche: bucket público `imagenes`, máximo 2 MB, JPG, PNG o WebP.
  - `perfiles/{user_id}/{archivo}` lo sube el dueño de la cuenta.
  - `empresas/{user_id}/{archivo}` y `vacantes/{user_id}/{archivo}` los sube solo un perfil `empresa`.

El dueño lee, sube, reemplaza y borra lo suyo. El administrador solo lee. En `imagenes`, quien tenga la ruta ve la imagen; no puede listar el bucket.

## Vacantes, para Jeremy

La política de `vacancies` no permite insertar desde el navegador. Publicar pasa por su `POST /vacancies`, que usa la clave de servicio y rechaza a la empresa que no está `Aprobada`.

```sql
alter table public.vacancies enable row level security;

create policy vacancies_sin_insert_desde_el_navegador
  on public.vacancies
  for insert
  to authenticated
  with check (false);
```

No está en la migración de Justin porque la tabla todavía no existe. Jeremy la incluye en la suya.
