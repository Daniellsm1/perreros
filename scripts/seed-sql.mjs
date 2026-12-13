// Genera supabase/seed.sql con los perros de ejemplo de data/mock.ts (opcional: solo para pruebas).
// Uso: node scripts/seed-sql.mjs   (Node ≥ 23 importa .ts quitando los tipos)
import { writeFileSync } from 'node:fs';
const { PERROS } = await import('../data/mock.ts');
const q = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const filas = PERROS.map((p) =>
  `(${[p.id, p.nombre, p.raza, p.sexo, p.fechaNac, p.peso, p.especialidad, p.estado, p.canilId, p.motivo, p.cuidados, p.ultimaRevision].map(q).join(', ')})`
);
const sql = `-- Perros de ejemplo (generado por scripts/seed-sql.mjs). No usar en producción real.
insert into public.perros (id, nombre, raza, sexo, fecha_nac, peso, especialidad, estado, canil_id, motivo, cuidados, ultima_revision) values
${filas.join(',\n')}
on conflict (id) do nothing;
`;
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log(`✔ supabase/seed.sql: ${PERROS.length} perros`);
