-- GoTrue escribe raw_app_meta_data después del insert. El trigger de alta
-- ya corrió y dejó al administrador como candidato. Este trigger lo corrige
-- cuando la clave de servicio guarda el rol.

create or replace function public.promote_administrador_from_app_metadata()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.raw_app_meta_data ->> 'role' = 'administrador'
     and old.raw_app_meta_data ->> 'role' is distinct from 'administrador' then
    update public.profiles
    set role = 'administrador'
    where id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function public.promote_administrador_from_app_metadata() from public, anon, authenticated;

create trigger justin_promote_administrador
  after update of raw_app_meta_data on auth.users
  for each row
  execute function public.promote_administrador_from_app_metadata();

update public.profiles
set role = 'administrador'
where id in (
  select id
  from auth.users
  where raw_app_meta_data ->> 'role' = 'administrador'
);
