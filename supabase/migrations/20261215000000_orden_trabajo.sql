-- perreros · K-9 — orden de trabajo del día (pantalla «Trabajo»).
-- Un solo orden por fecha. Solo el administrador lo crea o lo borra (no se edita: queda fijo);
-- todos los usuarios con sesión lo leen.

create table if not exists public.orden_trabajo (
  fecha       date primary key,
  bloques     text[] not null check (cardinality(bloques) between 1 and 3 and bloques <@ array['A', 'B', 'C']), -- uno o varios
  tamano      smallint not null check (tamano between 1 and 4),
  grupos      jsonb not null default '[]'::jsonb, -- [["p003","p017"],["p008", …], …] ids de perros
  creado_por  text not null default '',
  creado_en   timestamptz not null default now()
);

alter table public.orden_trabajo enable row level security;

create policy orden_trabajo_ver on public.orden_trabajo for select to authenticated using (true);
create policy orden_trabajo_crear on public.orden_trabajo for insert to authenticated
  with check ((select private.rol_actual()) = 'admin');
create policy orden_trabajo_borrar on public.orden_trabajo for delete to authenticated
  using ((select private.rol_actual()) = 'admin');

grant select, insert, delete on public.orden_trabajo to authenticated;
revoke all on public.orden_trabajo from anon;
