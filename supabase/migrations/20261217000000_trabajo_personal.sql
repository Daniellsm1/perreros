-- perreros · K-9 — «Trabajo» ahora sortea al personal DISPONIBLE (no a los caninos).
-- · Se quita la columna de bloques: ya no se eligen bloques.
-- · `grupos` guarda los nombres de las personas ([["Sgto. Pérez","Ana Ruiz"],["Cabo Gómez"], …]).
-- · Los órdenes guardados tienen ids de perros: ya no sirven y se borran (solo se mostraba el del día).

delete from public.orden_trabajo;
alter table public.orden_trabajo drop column if exists bloques;
alter table public.orden_trabajo drop column if exists bloque;
comment on column public.orden_trabajo.grupos is 'Nombres de las personas por grupo, en el orden en que se trabaja';

notify pgrst, 'reload schema';
