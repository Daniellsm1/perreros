-- perreros · K-9 — esquema inicial (Etapa 7)
-- Lectura: todo usuario autenticado. Escritura: solo perfiles con rol admin o veterinario.
-- Los ids de perros y registros son texto: la app los genera (compatibles con los datos de ejemplo p001…).

-- ---------- Tipos ----------
create type public.rol_usuario as enum ('admin', 'veterinario', 'usuario');
create type public.bloque_id as enum ('A', 'B', 'C');
create type public.ubicacion_canil as enum ('delantera', 'trasera');
create type public.especialidad as enum ('busqueda', 'ataque');
create type public.estado_perro as enum ('disponible', 'servicio', 'veterinaria', 'comision');
create type public.estado_dia as enum ('trabaja', 'descanso', 'veterinaria', 'servicio', 'comision');

-- ---------- Perfiles (1 por usuario de auth) ----------
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '',
  rol public.rol_usuario not null default 'usuario',
  creado_en timestamptz not null default now()
);

-- Esquema privado para funciones auxiliares (no expuesto por la API).
create schema if not exists private;

create or replace function private.rol_actual()
returns public.rol_usuario
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.perfiles where id = (select auth.uid());
$$;

create or replace function private.puede_editar()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select rol in ('admin', 'veterinario') from public.perfiles where id = (select auth.uid())), false);
$$;

revoke all on function private.rol_actual() from public, anon;
revoke all on function private.puede_editar() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.rol_actual() to authenticated;
grant execute on function private.puede_editar() to authenticated;

-- Perfil automático al registrarse (rol usuario; el admin asciende roles desde SQL/panel).
create or replace function private.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nombre', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function private.crear_perfil();

-- ---------- Caniles (estructura fija: A 1–20, B 21–40, C 1–17) ----------
create table public.caniles (
  id text primary key,                         -- 'A-01', 'B-21', 'C-05'
  bloque public.bloque_id not null,
  numero smallint not null,
  ubicacion public.ubicacion_canil,            -- null en el bloque C
  capacidad smallint not null,
  unique (bloque, numero),
  check ((bloque = 'C' and ubicacion is null and capacidad = 1 and numero between 1 and 17)
      or (bloque = 'A' and ubicacion is not null and capacidad = 2 and numero between 1 and 20)
      or (bloque = 'B' and ubicacion is not null and capacidad = 2 and numero between 21 and 40))
);

insert into public.caniles (id, bloque, numero, ubicacion, capacidad)
select 'A-' || lpad(n::text, 2, '0'), 'A'::public.bloque_id, n, case when n <= 10 then 'delantera' else 'trasera' end::public.ubicacion_canil, 2
from generate_series(1, 20) n
union all
select 'B-' || n, 'B'::public.bloque_id, n, case when n <= 30 then 'delantera' else 'trasera' end::public.ubicacion_canil, 2
from generate_series(21, 40) n
union all
select 'C-' || lpad(n::text, 2, '0'), 'C'::public.bloque_id, n, null::public.ubicacion_canil, 1
from generate_series(1, 17) n;

-- ---------- Perros ----------
create table public.perros (
  id text primary key default gen_random_uuid()::text,
  nombre text not null check (length(trim(nombre)) > 0),
  raza text not null,
  sexo text not null check (sexo in ('Macho', 'Hembra')),
  fecha_nac date not null check (fecha_nac <= current_date),  -- la edad se calcula en la app
  peso text not null,
  microchip text,
  guia text,
  especialidad public.especialidad not null,
  estado public.estado_perro not null default 'disponible',
  canil_id text not null references public.caniles (id),
  motivo text not null default '',
  cuidados text not null default '',
  ultima_revision text not null default '—',
  creado_en timestamptz not null default now()
);
create index perros_canil_id_idx on public.perros (canil_id);

-- Cupo del canil y especialidad acorde al bloque (A/B búsqueda, C ataque).
create or replace function private.validar_canil()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c public.caniles%rowtype;
  ocupados int;
begin
  select * into c from public.caniles where id = new.canil_id;
  if (c.bloque = 'C') <> (new.especialidad = 'ataque') then
    raise exception 'El canil % no corresponde a la especialidad %', new.canil_id, new.especialidad using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' or new.canil_id is distinct from old.canil_id then
    perform 1 from public.caniles where id = new.canil_id for update; -- serializa asignaciones al mismo canil
    select count(*) into ocupados from public.perros where canil_id = new.canil_id and id <> new.id;
    if ocupados >= c.capacidad then
      raise exception 'El canil % ya está completo (capacidad %)', new.canil_id, c.capacidad using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;

create trigger perros_validar_canil
  before insert or update of canil_id, especialidad on public.perros
  for each row execute function private.validar_canil();

-- ---------- Asistencia (solo lunes a jueves; vie–dom descanso fijo) ----------
create table public.asistencia (
  perro_id text not null references public.perros (id) on delete cascade,
  fecha date not null check (extract(isodow from fecha) between 1 and 4),
  estado public.estado_dia not null,
  primary key (perro_id, fecha)
);

-- ---------- Evaluaciones (ficha semanal / por fase) ----------
create table public.evaluaciones (
  id text primary key default gen_random_uuid()::text,
  perro_id text not null references public.perros (id) on delete cascade,
  plantilla_id text not null,                  -- 'busqueda' | 'ataque-f1'…'ataque-f4' (definidas en la app)
  semana smallint not null check (semana between 0 and 20),
  fecha date not null,
  evaluador text not null,
  items jsonb not null default '[]',           -- [{criterioId, nivel, observacion?}]
  sustancias jsonb not null default '[]',      -- búsqueda: [{explosivo, resultado encontro|parcial|no_encontro}]
  falta_critica text,
  ambiente jsonb,                              -- {temperatura, humedad? (solo ataque), viento}
  falsas_alarmas smallint,
  tiempo_min numeric(6, 1),
  observaciones text not null default '',
  creado_en timestamptz not null default now()
);
create index evaluaciones_perro_id_idx on public.evaluaciones (perro_id, semana);

-- ---------- Bitácora diaria (1 por perro y día) ----------
create table public.bitacora (
  id text primary key default gen_random_uuid()::text,
  perro_id text not null references public.perros (id) on delete cascade,
  fecha date not null,
  ejercicios jsonb not null default '[]',      -- [{nombre, nivel}]
  horas_olfativo numeric(4, 1) not null default 0,
  ciclos smallint,
  temp_corporal numeric(4, 1) not null,
  observaciones text not null default '',
  unique (perro_id, fecha)
);

-- ---------- Doble ciego (Anexo B, solo búsqueda) ----------
create table public.doble_ciego (
  id text primary key default gen_random_uuid()::text,
  perro_id text not null references public.perros (id) on delete cascade,
  fecha date not null,
  set_time_min smallint not null,
  pistas jsonb not null,                       -- 10 × {resultado, sustancia, tiempo, falsasAlarmas}
  firmas jsonb not null default '{}',          -- {oficial, instructor, veterinario, comandante}
  observaciones text not null default ''
);
create index doble_ciego_perro_id_idx on public.doble_ciego (perro_id);

-- ---------- Control veterinario ----------
create table public.control_vet (
  id text primary key default gen_random_uuid()::text,
  perro_id text not null references public.perros (id) on delete cascade,
  fecha date not null,
  peso text not null,
  temperatura numeric(4, 1) not null,
  vacunas text not null default '—',
  desparasitacion text not null default '—',
  observaciones text not null default '',
  veterinario text not null
);
create index control_vet_perro_id_idx on public.control_vet (perro_id, fecha desc);

-- ---------- RLS ----------
alter table public.perfiles enable row level security;
alter table public.caniles enable row level security;
alter table public.perros enable row level security;
alter table public.asistencia enable row level security;
alter table public.evaluaciones enable row level security;
alter table public.bitacora enable row level security;
alter table public.doble_ciego enable row level security;
alter table public.control_vet enable row level security;

-- Perfiles: cada uno ve el suyo; el admin ve todos y cambia roles.
create policy perfiles_ver on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or (select private.rol_actual()) = 'admin');
create policy perfiles_admin_actualiza on public.perfiles for update to authenticated
  using ((select private.rol_actual()) = 'admin')
  with check ((select private.rol_actual()) = 'admin');

-- Caniles: estructura fija, solo lectura.
create policy caniles_ver on public.caniles for select to authenticated using (true);

-- Datos de la unidad: lectura para todo autenticado; escritura para admin y veterinario.
do $$
declare t text;
begin
  foreach t in array array['perros', 'asistencia', 'evaluaciones', 'bitacora', 'doble_ciego', 'control_vet'] loop
    execute format('create policy %I on public.%I for select to authenticated using (true)', t || '_ver', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select private.puede_editar()))', t || '_crear', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select private.puede_editar())) with check ((select private.puede_editar()))', t || '_editar', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select private.puede_editar()))', t || '_borrar', t);
  end loop;
end $$;

-- Sin acceso anónimo.
revoke all on all tables in schema public from anon;
