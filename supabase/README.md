# Supabase

Proyecto en East US. En Authentication, el proveedor Email queda con "Confirm email" desactivado. La URL y la anon key se comparten por privado, nunca en el repo. La clave de servicio solo va a las variables del proyecto de Vercel cuya raíz es `api`.

## Orden

1. Jeremy aplica su migración y deja estas dos tablas, como mínimo:

```sql
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('candidato', 'empresa', 'administrador'))
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'Pendiente'
    check (status in ('Pendiente', 'Aprobada', 'Rechazada'))
);
```

Las columnas extra que agregue necesitan valor por defecto. El trigger de Justin inserta solo `id` y `role`. Si una columna nueva es `not null` y no tiene default, el registro se rompe.

2. Después se aplica [migrations/20261215210000_f1_trigger_consents_storage.sql](migrations/20261215210000_f1_trigger_consents_storage.sql). Crea `consents`, el trigger del perfil, los buckets privados y dos triggers sobre `companies`. Si `companies` todavía no existe, esta migración no corre.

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

El navegador sube el PDF directo a Storage, en la carpeta `{user_id}/{archivo}.pdf`. La API no recibe el archivo.

- Certificados del candidato: bucket `certificados`.
- Documentos de la empresa: bucket `documentos-empresa`.

El dueño lee, sube, reemplaza y borra lo suyo. El administrador solo lee.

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
