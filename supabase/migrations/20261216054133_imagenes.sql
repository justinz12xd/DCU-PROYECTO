-- Imágenes públicas: foto de perfil, logo de empresa y afiche de vacante.
-- El navegador sube directo. La carpeta es el id del usuario:
--   perfiles/{user_id}/{archivo}.jpg|png|webp
--   empresas/{user_id}/{archivo}.jpg|png|webp   solo rol empresa
--   vacantes/{user_id}/{archivo}.jpg|png|webp   solo rol empresa
-- Cualquiera que conozca la ruta puede ver el archivo. No puede listar el bucket.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'imagenes',
  'imagenes',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.puede_escribir_imagen(object_name text)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select
    array_length(storage.foldername(object_name), 1) = 2
    and (storage.foldername(object_name))[2] = (select auth.uid())::text
    and object_name ~* '\.(jpe?g|png|webp)$'
    and (
      (storage.foldername(object_name))[1] = 'perfiles'
      or (
        (storage.foldername(object_name))[1] in ('empresas', 'vacantes')
        and exists (
          select 1
          from public.profiles
          where id = (select auth.uid())
            and role = 'empresa'
        )
      )
    )
$$;

revoke all on function public.puede_escribir_imagen(text) from public, anon;
grant execute on function public.puede_escribir_imagen(text) to authenticated;

create policy imagenes_insert_propietario
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'imagenes'
    and public.puede_escribir_imagen(name)
  );

create policy imagenes_select_propietario_o_admin
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'imagenes'
    and (
      public.is_administrador()
      or public.puede_escribir_imagen(name)
    )
  );

create policy imagenes_update_propietario
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'imagenes'
    and public.puede_escribir_imagen(name)
  )
  with check (
    bucket_id = 'imagenes'
    and public.puede_escribir_imagen(name)
  );

create policy imagenes_delete_propietario
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'imagenes'
    and public.puede_escribir_imagen(name)
  );
