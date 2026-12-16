-- Prueba de RLS del esquema (carril de Jeremy) junto con la migración de Justin.
-- Corre sobre una base desechable, nunca sobre el proyecto real:
--
--   docker run -d --name pg-rls -e POSTGRES_PASSWORD=postgres -p 54329:5432 public.ecr.aws/supabase/postgres:17.12.0.000
--   (la imagen no trae storage: crear storage.buckets, storage.objects y storage.foldername antes)
--   psql -h localhost -p 54329 -U postgres -v ON_ERROR_STOP=1 -f supabase/migrations/20261215200000_f0_schema_rls.sql
--   psql ... -f supabase/migrations/20261215210000_f1_trigger_consents_storage.sql
--   psql ... -f supabase/tests/rls_check.sql
--
-- Termina con "RLS OK". Cualquier regla rota corta el script con un error.

\set ON_ERROR_STOP 1

-- Simula la sesión de un usuario de Supabase.
create or replace function pg_temp.login(user_id text, jwt_role text) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(user_id, ''), true);
  perform set_config('request.jwt.claim.role', jwt_role, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', user_id, 'role', jwt_role)::text, true);
  execute format('set local role %I', jwt_role);
end;
$$;

-- Usuarios: el trigger de Justin crea profiles.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'c1@example.com', '{"role":"candidato"}', '{}'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'c2@example.com', '{"role":"administrador"}', '{}'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'e1@example.com', '{"role":"empresa"}', '{}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'e2@example.com', '{"role":"empresa"}', '{}'),
  ('cccccccc-0000-0000-0000-000000000001', 'a@example.com', '{}', '{"role":"administrador"}');

do $$ begin
  assert (select role from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000002') = 'candidato',
    'el navegador no puede pedir administrador';
  assert (select role from public.profiles where id = 'cccccccc-0000-0000-0000-000000000001') = 'administrador',
    'el admin entra por app_metadata';
end $$;

-- Empresa 1 se registra pidiendo Aprobada: queda Pendiente.
begin;
select pg_temp.login('bbbbbbbb-0000-0000-0000-000000000001', 'authenticated');
insert into public.companies (legal_name, ruc, status)
values ('Empresa Uno S.A.', '1790012345001', 'Aprobada');
update public.companies set sector = 'Tecnología' where owner_id = auth.uid();
do $$ begin
  assert (select status from public.companies where owner_id = auth.uid()) = 'Pendiente', 'nace Pendiente';
  begin
    update public.companies set status = 'Aprobada' where owner_id = auth.uid();
    raise exception 'FALLO: la empresa cambió su estado';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.vacancies (company_id, title, description)
    values (public.my_company_id(), 'Vacante directa', 'Intento de publicar sin pasar por la API');
    raise exception 'FALLO: la empresa insertó una vacante desde el navegador';
  exception when insufficient_privilege then null;
  end;
end $$;
commit;

-- Empresa 2 queda Pendiente. Un candidato no puede crear empresa.
begin;
select pg_temp.login('bbbbbbbb-0000-0000-0000-000000000002', 'authenticated');
insert into public.companies (legal_name, ruc) values ('Empresa Dos S.A.', '1790098765001');
commit;

begin;
select pg_temp.login('aaaaaaaa-0000-0000-0000-000000000001', 'authenticated');
do $$ begin
  insert into public.companies (legal_name, ruc) values ('Falsa', '1790000000001');
  raise exception 'FALLO: un candidato creó una empresa';
exception when insufficient_privilege then null;
end $$;
commit;

-- La API (clave de servicio) aprueba a la empresa 1 y publica dos vacantes.
begin;
select pg_temp.login(null, 'service_role');
update public.companies set status = 'Aprobada' where ruc = '1790012345001';
insert into public.vacancies (id, company_id, title, description, status)
select 'dddddddd-0000-0000-0000-000000000001', id, 'Desarrollador junior', 'Desarrollo web con React y FastAPI.', 'Publicada'
from public.companies where ruc = '1790012345001';
insert into public.vacancies (id, company_id, title, description, status)
select 'dddddddd-0000-0000-0000-000000000002', id, 'Vacante retirada', 'Vacante retirada por moderación.', 'Retirada'
from public.companies where ruc = '1790012345001';
commit;

-- Candidato 1: ve solo lo publicado, postula y completa su perfil.
begin;
select pg_temp.login('aaaaaaaa-0000-0000-0000-000000000001', 'authenticated');
do $$ begin
  assert (select count(*) from public.vacancies) = 1, 'el candidato ve solo vacantes Publicadas';
  assert (select count(*) from public.companies) = 1, 'el candidato ve solo empresas Aprobadas';
  assert (select count(*) from public.profiles) = 1, 'el candidato ve solo su perfil';
  begin
    insert into public.applications (vacancy_id, status)
    values ('dddddddd-0000-0000-0000-000000000001', 'Aceptada');
    raise exception 'FALLO: el candidato se puso Aceptada';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.applications (vacancy_id) values ('dddddddd-0000-0000-0000-000000000002');
    raise exception 'FALLO: postuló a una vacante Retirada';
  exception when insufficient_privilege then null;
  end;
end $$;
insert into public.applications (vacancy_id, message)
values ('dddddddd-0000-0000-0000-000000000001', 'Me interesa');
do $$ begin
  begin
    insert into public.applications (vacancy_id) values ('dddddddd-0000-0000-0000-000000000001');
    raise exception 'FALLO: postuló dos veces';
  exception when unique_violation then null;
  end;
  begin
    update public.applications set status = 'Aceptada' where candidate_id = auth.uid();
    raise exception 'FALLO: el candidato cambió el estado';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.certificates (title, file_path) values ('Curso', 'otro-usuario/curso.pdf');
    raise exception 'FALLO: certificado fuera de su carpeta';
  exception when check_violation then null;
  end;
end $$;
insert into public.candidate_profiles (cedula, first_names, last_names, phone)
values ('1710034065', 'Ana', 'Pérez', '0991234567');
insert into public.candidate_skills (name, level) values ('Python', 'Avanzado');
insert into public.certificates (title, file_path)
values ('Curso de Python', 'aaaaaaaa-0000-0000-0000-000000000001/curso.pdf');
commit;

-- Empresa 1 ve la postulación y los datos de su postulante. Empresa 2 no.
begin;
select pg_temp.login('bbbbbbbb-0000-0000-0000-000000000001', 'authenticated');
do $$ begin
  assert (select count(*) from public.applications) = 1, 'la empresa ve las postulaciones de sus vacantes';
  assert (select count(*) from public.candidate_profiles) = 1, 'la empresa ve el perfil de su postulante';
  assert (select count(*) from public.candidate_skills) = 1, 'la empresa ve las competencias de su postulante';
  assert (select count(*) from public.vacancies) = 2, 'la empresa ve todas sus vacantes';
end $$;
commit;

begin;
select pg_temp.login('bbbbbbbb-0000-0000-0000-000000000002', 'authenticated');
do $$ begin
  assert (select count(*) from public.applications) = 0, 'otra empresa no ve postulaciones ajenas';
  assert (select count(*) from public.candidate_profiles) = 0, 'otra empresa no ve perfiles ajenos';
  assert (select count(*) from public.companies) = 2, 've la suya (Pendiente) y la Aprobada';
end $$;
commit;

-- Candidato 2 no ve nada del candidato 1.
begin;
select pg_temp.login('aaaaaaaa-0000-0000-0000-000000000002', 'authenticated');
do $$ begin
  assert (select count(*) from public.applications) = 0, 'no ve postulaciones ajenas';
  assert (select count(*) from public.candidate_profiles) = 0, 'no ve perfiles ajenos';
  assert (select count(*) from public.certificates) = 0, 'no ve certificados ajenos';
end $$;
commit;

-- Admin ve todo.
begin;
select pg_temp.login('cccccccc-0000-0000-0000-000000000001', 'authenticated');
do $$ begin
  assert (select count(*) from public.profiles) = 5, 'el admin ve todos los perfiles';
  assert (select count(*) from public.companies) = 2, 'el admin ve todas las empresas';
  assert (select count(*) from public.vacancies) = 2, 'el admin ve todas las vacantes';
  assert (select count(*) from public.applications) = 1, 'el admin ve todas las postulaciones';
end $$;
commit;

-- Si moderación retira la vacante, el candidato la sigue viendo en "mis postulaciones".
begin;
select pg_temp.login(null, 'service_role');
update public.vacancies set status = 'Retirada' where id = 'dddddddd-0000-0000-0000-000000000001';
commit;

begin;
select pg_temp.login('aaaaaaaa-0000-0000-0000-000000000001', 'authenticated');
do $$ begin
  assert (select count(*) from public.vacancies) = 1, 'el candidato ve la vacante a la que postuló';
end $$;
commit;

-- anon no lee nada.
begin;
select pg_temp.login(null, 'anon');
do $$ begin
  perform 1 from public.vacancies;
  raise exception 'FALLO: anon leyó vacantes';
exception when insufficient_privilege then null;
end $$;
commit;

select 'RLS OK' as resultado;
