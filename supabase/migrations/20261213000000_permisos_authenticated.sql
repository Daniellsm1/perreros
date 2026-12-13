-- perreros · K-9 — permisos de tabla para usuarios con sesión.
-- Los proyectos nuevos de Supabase ya no dan acceso automático a las tablas de `public` desde la API:
-- sin estos GRANT, la app no podía leer `perfiles` (el rol quedaba en Usuario) ni los perros.
-- Qué puede hacer cada rol lo siguen decidiendo las políticas RLS del esquema inicial.

grant usage on schema public to authenticated;

-- Perfiles: leer el propio (o todos si es admin); el admin cambia roles.
grant select, update on public.perfiles to authenticated;

-- Caniles: estructura fija, solo lectura.
grant select on public.caniles to authenticated;

-- Datos de la unidad: lectura para todos; escritura solo admin/veterinario (lo filtra RLS).
grant select, insert, update, delete on
  public.perros, public.asistencia, public.evaluaciones,
  public.bitacora, public.doble_ciego, public.control_vet
to authenticated;

-- Anónimos: sin acceso (se repite por si acaso).
revoke all on all tables in schema public from anon;
