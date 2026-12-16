-- perreros · K-9 — personal de la unidad (pantalla «Personal»).
-- Lista de personas con su estado (se mantiene hasta que se cambie) y los estados extra que crea el admin.
-- Solo el administrador puede leer y modificar estas tablas.

create table if not exists public.personal (
  id      text primary key,
  nombre  text not null check (length(trim(nombre)) > 0),
  estado  text not null default 'DISPONIBLE',
  orden   smallint not null default 0 -- posición en la lista
);

-- Estados creados por el admin (los 5 de fábrica viven en la app: DISPONIBLE, VACACIONES, AGREGADO, COMISIÓN, NO DISPONIBLE).
create table if not exists public.estados_personal (
  nombre  text primary key check (length(trim(nombre)) > 0)
);

alter table public.personal enable row level security;
alter table public.estados_personal enable row level security;

do $$
declare t text;
begin
  foreach t in array array['personal', 'estados_personal'] loop
    execute format('create policy %I on public.%I for select to authenticated using ((select private.rol_actual()) = ''admin'')', t || '_ver', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select private.rol_actual()) = ''admin'')', t || '_crear', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select private.rol_actual()) = ''admin'') with check ((select private.rol_actual()) = ''admin'')', t || '_editar', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select private.rol_actual()) = ''admin'')', t || '_borrar', t);
  end loop;
end $$;

grant select, insert, update, delete on public.personal, public.estados_personal to authenticated;
revoke all on public.personal, public.estados_personal from anon;

notify pgrst, 'reload schema';
