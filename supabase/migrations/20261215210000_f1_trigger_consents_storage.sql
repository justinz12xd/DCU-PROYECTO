-- Carril de Justin. Crea el mínimo de profiles y companies para que los
-- triggers puedan existir. Jeremy agrega columnas con valor por defecto;
-- no vuelve a crear estas tablas.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('candidato', 'empresa', 'administrador'))
);

alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, public;
grant select on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

create policy profiles_select_propio
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'Pendiente'
    check (status in ('Pendiente', 'Aprobada', 'Rechazada'))
);

alter table public.companies enable row level security;

revoke all on table public.companies from anon, authenticated, public;
grant all on table public.companies to service_role;

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  documento text not null check (documento in ('terminos', 'privacidad')),
  version text not null,
  aceptado_en timestamptz not null default now(),
  unique (user_id, documento, version)
);

create index consents_user_id_idx on public.consents (user_id);

alter table public.consents enable row level security;

revoke all on table public.consents from anon, public;
grant select, insert on table public.consents to authenticated;
grant all on table public.consents to service_role;

create policy consents_select_propio
  on public.consents
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy consents_insert_propio
  on public.consents
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- El rol administrador solo entra por raw_app_meta_data, que escribe la clave de
-- servicio. El registro público no puede pedirlo: si lo intenta, queda candidato.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  app_role text := nullif(new.raw_app_meta_data ->> 'role', '');
  requested_role text := nullif(new.raw_user_meta_data ->> 'role', '');
  final_role text;
begin
  if app_role = 'administrador' then
    final_role := 'administrador';
  elsif requested_role in ('candidato', 'empresa') then
    final_role := requested_role;
  else
    final_role := 'candidato';
  end if;

  insert into public.profiles (id, role)
  values (new.id, final_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- El navegador puede crear la empresa, pero no puede nacer Aprobada ni cambiar
-- el estado. Ese cambio pasa por la API, que usa la clave de servicio.
create or replace function public.keep_company_pending_on_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'service_role' then
    return new;
  end if;
  new.status := 'Pendiente';
  return new;
end;
$$;

create or replace function public.block_company_status_change_from_browser()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'El estado de la empresa solo lo cambia la API';
  end if;
  return new;
end;
$$;

revoke all on function public.keep_company_pending_on_insert() from public, anon, authenticated;
revoke all on function public.block_company_status_change_from_browser() from public, anon, authenticated;

create trigger justin_keep_company_pending_on_insert
  before insert on public.companies
  for each row
  execute function public.keep_company_pending_on_insert();

create trigger justin_block_company_status_change
  before update on public.companies
  for each row
  execute function public.block_company_status_change_from_browser();

create trigger justin_create_profile_on_signup
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create or replace function public.is_administrador()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'administrador'
  );
end;
$$;

revoke all on function public.is_administrador() from public, anon;
grant execute on function public.is_administrador() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('certificados', 'certificados', false, 5242880, array['application/pdf']::text[]),
  ('documentos-empresa', 'documentos-empresa', false, 5242880, array['application/pdf']::text[])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- La carpeta es {user_id}/{archivo}.pdf. El navegador sube el archivo directo;
-- la API no lo recibe porque Vercel corta el cuerpo en 4,5 MB y el PDF llega a 5 MB.

create policy certificados_insert_propietario
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy certificados_select_propietario_o_admin
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'certificados'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_administrador()
    )
  );

create policy certificados_update_propietario
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy certificados_delete_propietario
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy documentos_empresa_insert_propietario
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'documentos-empresa'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy documentos_empresa_select_propietario_o_admin
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'documentos-empresa'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_administrador()
    )
  );

create policy documentos_empresa_update_propietario
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'documentos-empresa'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'documentos-empresa'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy documentos_empresa_delete_propietario
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'documentos-empresa'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
