-- Carril de Jeremy. Esquema base y RLS.
-- Se aplica ANTES de 20261215210000_f1_trigger_consents_storage.sql (Justin), que
-- agrega consents, el trigger que crea el perfil, los buckets y los triggers que
-- protegen companies.status. Por eso aquí no se crea consents.
--
-- Estados:
--   companies.status     Pendiente | Aprobada | Rechazada   (lo cambia la API)
--   vacancies.status     Publicada | Retirada               (moderación en la API)
--   applications.status  Enviada -> En revisión -> Entrevista -> Aceptada
--                        cualquiera no final -> Rechazada   (ATS en la API)
--
-- Escrituras que el navegador NO puede hacer: crear vacantes, cambiar estados de
-- empresas, vacantes o postulaciones, y cambiar el rol del perfil. Esas pasan por
-- FastAPI con la clave de servicio.
--
-- Semilla: las filas de auth.users disparan el trigger de Justin, que crea profiles.
-- Después van companies (owner_id), vacancies, etc. Con la clave de servicio
-- auth.uid() es null: owner_id, user_id y candidate_id se escriben explícitos.

-- Usuarios y roles. El trigger de Justin inserta solo id y role: toda columna
-- extra necesita default.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('candidato', 'empresa', 'administrador')),
  created_at timestamptz not null default now()
);

-- Empresas. Un usuario empresa tiene una sola empresa.
-- document_path es la ruta dentro del bucket documentos-empresa: {owner_id}/{archivo}.pdf
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique default auth.uid() references public.profiles (id) on delete cascade,
  legal_name text not null check (char_length(btrim(legal_name)) between 2 and 160),
  ruc text not null unique check (ruc ~ '^[0-9]{13}$'),
  email text not null default '',
  phone text not null default '',
  sector text not null default '',
  description text not null default '',
  website text not null default '',
  document_path text check (document_path is null or document_path ~* ('^' || owner_id::text || '/.+\.pdf$')),
  status text not null default 'Pendiente'
    check (status in ('Pendiente', 'Aprobada', 'Rechazada')),
  created_at timestamptz not null default now()
);

-- Perfil del candidato (F3).
create table public.candidate_profiles (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  cedula text unique check (cedula is null or cedula ~ '^[0-9]{10}$'),
  first_names text not null default '',
  last_names text not null default '',
  phone text not null default '' check (phone = '' or phone ~ '^09[0-9]{8}$'),
  city text not null default '',
  birth_date date,
  summary text not null default '' check (char_length(summary) <= 2000),
  updated_at timestamptz not null default now()
);

-- Competencias del candidato.
create table public.candidate_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  level text not null default 'Intermedio' check (level in ('Básico', 'Intermedio', 'Avanzado')),
  unique (user_id, name)
);

-- Certificados. file_path es la ruta dentro del bucket certificados: {user_id}/{archivo}.pdf
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 160),
  issuer text not null default '',
  issued_on date,
  file_path text not null check (file_path ~* ('^' || user_id::text || '/.+\.pdf$')),
  created_at timestamptz not null default now()
);

create index certificates_user_id_idx on public.certificates (user_id);

-- Vacantes. Solo se crean con POST /vacancies (empresa Aprobada).
create table public.vacancies (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 5 and 120),
  description text not null check (char_length(btrim(description)) between 20 and 5000),
  city text not null default '',
  modality text not null default 'Presencial' check (modality in ('Presencial', 'Remoto', 'Híbrido')),
  area text not null default '',
  salary_min numeric(10, 2) check (salary_min between 0 and 100000),
  salary_max numeric(10, 2) check (salary_max between 0 and 100000),
  closes_on date,
  status text not null default 'Publicada' check (status in ('Publicada', 'Retirada')),
  created_at timestamptz not null default now(),
  check (salary_min is null or salary_max is null or salary_min <= salary_max)
);

create index vacancies_company_id_idx on public.vacancies (company_id);
create index vacancies_status_idx on public.vacancies (status);

-- Postulaciones. El candidato postula desde el navegador; el estado lo mueve la API.
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references public.vacancies (id) on delete cascade,
  candidate_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status text not null default 'Enviada'
    check (status in ('Enviada', 'En revisión', 'Entrevista', 'Aceptada', 'Rechazada')),
  message text not null default '' check (char_length(message) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (vacancy_id, candidate_id)
);

create index applications_candidate_id_idx on public.applications (candidate_id);

-- Funciones auxiliares de RLS. security definer evita la recursión entre políticas.
create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.my_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.companies where owner_id = auth.uid()
$$;

-- true si el candidato postuló a una vacante de la empresa del usuario actual.
create or replace function public.is_my_applicant(candidate uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.applications a
    join public.vacancies v on v.id = a.vacancy_id
    join public.companies c on c.id = v.company_id
    where a.candidate_id = candidate
      and c.owner_id = auth.uid()
  )
$$;

-- true si el usuario actual postuló a la vacante (para que la siga viendo si la retiran).
create or replace function public.has_applied(vacancy uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.applications
    where vacancy_id = vacancy and candidate_id = auth.uid()
  )
$$;

revoke all on function public.my_role() from public, anon;
revoke all on function public.my_company_id() from public, anon;
revoke all on function public.is_my_applicant(uuid) from public, anon;
revoke all on function public.has_applied(uuid) from public, anon;
grant execute on function public.my_role() to authenticated;
grant execute on function public.my_company_id() to authenticated;
grant execute on function public.is_my_applicant(uuid) to authenticated;
grant execute on function public.has_applied(uuid) to authenticated;

-- Permisos. anon no lee nada. authenticated recibe solo lo que usa; RLS filtra filas.
revoke all on table
  public.profiles, public.companies, public.candidate_profiles, public.candidate_skills,
  public.certificates, public.vacancies, public.applications
from anon, authenticated, public;

grant all on table
  public.profiles, public.companies, public.candidate_profiles, public.candidate_skills,
  public.certificates, public.vacancies, public.applications
to service_role;

grant select on table public.profiles to authenticated;
grant select, insert on table public.companies to authenticated;
-- status, owner_id e id no se editan desde el navegador.
grant update (legal_name, ruc, email, phone, sector, description, website, document_path)
  on table public.companies to authenticated;
grant select, insert, update on table public.candidate_profiles to authenticated;
grant select, insert, update, delete on table public.candidate_skills to authenticated;
grant select, insert, update, delete on table public.certificates to authenticated;
grant select on table public.vacancies to authenticated;
grant select, insert on table public.applications to authenticated;

alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.candidate_profiles enable row level security;
alter table public.candidate_skills enable row level security;
alter table public.certificates enable row level security;
alter table public.vacancies enable row level security;
alter table public.applications enable row level security;

-- profiles: cada uno ve el suyo; el administrador ve todos. Nadie cambia su rol.
create policy profiles_select_propio_o_admin
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.my_role() = 'administrador');

-- companies: la empresa ve y edita la suya; todos ven las Aprobadas; el admin ve todas.
create policy companies_select
  on public.companies for select to authenticated
  using (owner_id = auth.uid() or status = 'Aprobada' or public.my_role() = 'administrador');

create policy companies_insert_propia
  on public.companies for insert to authenticated
  with check (owner_id = auth.uid() and public.my_role() = 'empresa');

create policy companies_update_propia
  on public.companies for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Datos del candidato: el dueño los gestiona; los ven el admin y las empresas
-- a cuyas vacantes postuló.
create policy candidate_profiles_select
  on public.candidate_profiles for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'administrador' or public.is_my_applicant(user_id));

create policy candidate_profiles_insert_propio
  on public.candidate_profiles for insert to authenticated
  with check (user_id = auth.uid() and public.my_role() = 'candidato');

create policy candidate_profiles_update_propio
  on public.candidate_profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy candidate_skills_select
  on public.candidate_skills for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'administrador' or public.is_my_applicant(user_id));

create policy candidate_skills_insert_propio
  on public.candidate_skills for insert to authenticated
  with check (user_id = auth.uid() and public.my_role() = 'candidato');

create policy candidate_skills_update_propio
  on public.candidate_skills for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy candidate_skills_delete_propio
  on public.candidate_skills for delete to authenticated
  using (user_id = auth.uid());

create policy certificates_select
  on public.certificates for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'administrador' or public.is_my_applicant(user_id));

create policy certificates_insert_propio
  on public.certificates for insert to authenticated
  with check (user_id = auth.uid() and public.my_role() = 'candidato');

create policy certificates_update_propio
  on public.certificates for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy certificates_delete_propio
  on public.certificates for delete to authenticated
  using (user_id = auth.uid());

-- vacancies: todos ven las Publicadas; la empresa ve las suyas; el admin ve todas;
-- el candidato sigue viendo las que postuló. Insertar solo por la API.
create policy vacancies_select
  on public.vacancies for select to authenticated
  using (
    status = 'Publicada'
    or company_id = public.my_company_id()
    or public.my_role() = 'administrador'
    or public.has_applied(id)
  );

create policy vacancies_sin_insert_desde_el_navegador
  on public.vacancies
  for insert
  to authenticated
  with check (false);

-- applications: el candidato postula a una vacante Publicada y ve las suyas; la
-- empresa ve las de sus vacantes; el admin ve todas. El estado lo mueve la API.
create policy applications_select
  on public.applications for select to authenticated
  using (
    candidate_id = auth.uid()
    or public.my_role() = 'administrador'
    or exists (
      select 1 from public.vacancies v
      where v.id = vacancy_id and v.company_id = public.my_company_id()
    )
  );

create policy applications_insert_candidato
  on public.applications for insert to authenticated
  with check (
    candidate_id = auth.uid()
    and status = 'Enviada'
    and public.my_role() = 'candidato'
    and exists (
      select 1 from public.vacancies v
      where v.id = vacancy_id and v.status = 'Publicada'
    )
  );
