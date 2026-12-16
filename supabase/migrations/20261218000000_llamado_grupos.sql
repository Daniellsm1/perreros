-- perreros · K-9 — llamado de grupos con notificaciones (pantalla «Trabajo»).
-- · `orden_trabajo.grupo_llamado`: 0 = ningún grupo llamado; N = el grupo N está en turno (los anteriores ya pasaron).
--   Solo lo cambia la función «llamar-grupo» (con la clave secreta); los clientes siguen sin permiso de update.
-- · `suscripciones_push`: un dispositivo por fila (los que tocaron «Activar avisos»). Cada usuario ve y borra los suyos;
--   la función los lee todos para enviar el aviso.
-- · Realtime en `orden_trabajo` para que la pantalla resalte el grupo en turno al instante.

alter table public.orden_trabajo add column if not exists grupo_llamado smallint not null default 0;
alter table public.orden_trabajo add column if not exists llamado_en timestamptz;

create table if not exists public.suscripciones_push (
  endpoint   text primary key,
  p256dh     text not null,
  auth       text not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  creado_en  timestamptz not null default now()
);
create index if not exists suscripciones_push_user_id_idx on public.suscripciones_push (user_id);

alter table public.suscripciones_push enable row level security;

create policy suscripciones_push_ver on public.suscripciones_push for select to authenticated
  using (user_id = (select auth.uid()));
create policy suscripciones_push_crear on public.suscripciones_push for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy suscripciones_push_editar on public.suscripciones_push for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy suscripciones_push_borrar on public.suscripciones_push for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.suscripciones_push to authenticated;
revoke all on public.suscripciones_push from anon;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orden_trabajo'
  ) then
    alter publication supabase_realtime add table public.orden_trabajo;
  end if;
end $$;

notify pgrst, 'reload schema';
