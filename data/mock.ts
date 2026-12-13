// Datos de ejemplo (Etapa 1). Se reemplazarán por Supabase en la Etapa 7.
import type { Bloque, BloqueId, Canil, EstadoPerro, Especialidad, Perro } from './types';

export const BLOQUES: Bloque[] = [
  { id: 'A', nombre: 'Bloque A', especialidad: 'busqueda', rol: 'Búsqueda' },
  { id: 'B', nombre: 'Bloque B', especialidad: 'busqueda', rol: 'Búsqueda' },
  { id: 'C', nombre: 'Bloque C', especialidad: 'ataque', rol: 'Ataque' },
];

const ALTURAS = [384, 360, 400, 376, 408, 360, 400, 392, 416, 376];

export const canilId = (bloque: BloqueId, numero: number) =>
  `${bloque}-${String(numero).padStart(2, '0')}`;

function crearCaniles(): Canil[] {
  const out: Canil[] = [];
  // A: 1–20, B: 21–40 (numeración consecutiva). 10 delanteros + 10 traseros. Hasta 2 perros.
  (['A', 'B'] as const).forEach((b, bi) => {
    for (let i = 1; i <= 20; i++) {
      const numero = bi * 20 + i;
      out.push({
        id: canilId(b, numero),
        bloque: b,
        numero,
        ubicacion: i <= 10 ? 'delantera' : 'trasera',
        capacidad: 2,
        altura: ALTURAS[(numero + bi) % ALTURAS.length],
      });
    }
  });
  // C: 1–17, lista única, 1 perro por canil.
  for (let n = 1; n <= 17; n++) {
    out.push({ id: canilId('C', n), bloque: 'C', numero: n, ubicacion: null, capacidad: 1, altura: ALTURAS[(n + 3) % ALTURAS.length] });
  }
  return out;
}

export const CANILES: Canil[] = crearCaniles();

// [canil, nombre, raza, sexo, edad, peso, estado, motivo, cuidados, revisión]
type Fila = [string, string, string, 'M' | 'H', string, string, EstadoPerro, string, string, string];

const FILAS: Fila[] = [
  // ---- Bloque A (1–20) ----
  ['A-01', 'Rex', 'Pastor Alemán', 'M', '5 años', '34 kg', 'servicio', 'En operación de búsqueda', 'Sin alergias', '10 dic 2026'],
  ['A-02', 'Luna', 'Border Collie', 'H', '3 años', '19 kg', 'disponible', 'Disponible para despliegue', 'Sin alergias', '10 dic 2026'],
  ['A-03', 'Thor', 'Labrador Retriever', 'M', '4 años', '31 kg', 'disponible', 'Entrenamiento olfativo', 'Sin alergias', '09 dic 2026'],
  ['A-03', 'Kiara', 'Springer Spaniel', 'H', '2 años', '16 kg', 'disponible', 'Entrenamiento olfativo', 'Piel sensible', '09 dic 2026'],
  ['A-04', 'Maya', 'Pastor Belga Malinois', 'H', '3 años', '27 kg', 'veterinaria', 'Control de cadera', 'Displasia leve', '08 dic 2026'],
  ['A-05', 'Zeus', 'Bloodhound', 'M', '6 años', '46 kg', 'comision', 'En comisión — apoyo a la Policía', 'Dieta baja en grasa', '07 dic 2026'],
  ['A-06', 'Nina', 'Beagle', 'H', '2 años', '12 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['A-07', 'Bruno', 'Labrador Retriever', 'M', '5 años', '33 kg', 'servicio', 'Búsqueda y rescate', 'Sin alergias', '08 dic 2026'],
  ['A-07', 'Coco', 'Labrador Retriever', 'M', '1 año', '24 kg', 'disponible', 'Socialización', 'Sin alergias', '09 dic 2026'],
  ['A-08', 'Sol', 'Golden Retriever', 'H', '4 años', '28 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['A-09', 'Dante', 'Pastor Alemán', 'M', '7 años', '36 kg', 'veterinaria', 'En observación — fatiga', 'Control cardíaco', '08 dic 2026'],
  ['A-10', 'Canela', 'Cocker Spaniel', 'H', '3 años', '13 kg', 'disponible', 'Disponible', 'Oídos sensibles', '10 dic 2026'],
  ['A-11', 'Rocco', 'Pastor Belga Malinois', 'M', '4 años', '29 kg', 'servicio', 'Detección en aeropuerto', 'Sin alergias', '09 dic 2026'],
  ['A-12', 'Duna', 'Springer Spaniel', 'H', '3 años', '17 kg', 'disponible', 'Detección de explosivos', 'Sin alergias', '09 dic 2026'],
  ['A-12', 'Niebla', 'Springer Spaniel', 'H', '3 años', '16 kg', 'veterinaria', 'Revisión dental', 'Sin alergias', '07 dic 2026'],
  ['A-13', 'Toby', 'Beagle', 'M', '5 años', '14 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['A-14', 'Hera', 'Pastor Holandés', 'H', '2 años', '26 kg', 'servicio', 'Búsqueda en edificaciones', 'Sin alergias', '08 dic 2026'],
  ['A-15', 'Simba', 'Labrador Retriever', 'M', '6 años', '35 kg', 'veterinaria', 'Postoperatorio', 'Sin alergias', '06 dic 2026'],
  ['A-16', 'Olivia', 'Border Collie', 'H', '3 años', '18 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['A-17', 'Tango', 'Bloodhound', 'M', '4 años', '44 kg', 'servicio', 'Rastreo de evidencias', 'Dieta especial', '09 dic 2026'],
  ['A-18', 'Lía', 'Beagle', 'H', '2 años', '12 kg', 'disponible', 'Detección en paquetería', 'Sin alergias', '09 dic 2026'],
  ['A-18', 'Mili', 'Beagle', 'H', '2 años', '11 kg', 'servicio', 'Detección en encomiendas', 'Sin alergias', '08 dic 2026'],
  ['A-19', 'Argos', 'Pastor Alemán', 'M', '5 años', '33 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['A-20', 'Frida', 'Golden Retriever', 'H', '4 años', '27 kg', 'veterinaria', 'En observación — digestivo', 'Estómago sensible', '08 dic 2026'],
  // ---- Bloque B (21–40) ----
  ['B-21', 'Max', 'Pastor Belga Malinois', 'M', '4 años', '30 kg', 'servicio', 'Detección de explosivos', 'Sin alergias', '09 dic 2026'],
  ['B-22', 'Nala', 'Labrador Retriever', 'H', '3 años', '26 kg', 'disponible', 'Detección en vehículos', 'Sin alergias', '09 dic 2026'],
  ['B-22', 'Kira', 'Labrador Retriever', 'H', '3 años', '27 kg', 'disponible', 'Detección en vehículos', 'Sin alergias', '09 dic 2026'],
  ['B-23', 'Jack', 'Jack Russell Terrier', 'M', '2 años', '8 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['B-24', 'Dama', 'Bloodhound', 'H', '5 años', '40 kg', 'comision', 'En comisión — evento oficial', 'Dieta baja en grasa', '08 dic 2026'],
  ['B-25', 'Loki', 'Pastor Holandés', 'M', '3 años', '28 kg', 'veterinaria', 'Lesión de almohadilla', 'Sin alergias', '07 dic 2026'],
  ['B-26', 'Abril', 'Springer Spaniel', 'H', '2 años', '16 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['B-27', 'Boss', 'Pastor Alemán', 'M', '6 años', '37 kg', 'servicio', 'Búsqueda y rescate', 'Displasia leve', '08 dic 2026'],
  ['B-28', 'Mía', 'Beagle', 'H', '1 año', '10 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['B-29', 'Odín', 'Pastor Belga Malinois', 'M', '4 años', '29 kg', 'servicio', 'Detección de explosivos', 'Sin alergias', '09 dic 2026'],
  ['B-29', 'Freya', 'Pastor Belga Malinois', 'H', '3 años', '26 kg', 'disponible', 'Calibración olfativa', 'Sin alergias', '09 dic 2026'],
  ['B-30', 'Zara', 'Labrador Retriever', 'H', '5 años', '28 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['B-31', 'Rayo', 'Border Collie', 'M', '3 años', '20 kg', 'servicio', 'Búsqueda en escombros', 'Sin alergias', '08 dic 2026'],
  ['B-32', 'India', 'Bloodhound', 'H', '4 años', '41 kg', 'veterinaria', 'En observación — patas', 'Dieta especial', '08 dic 2026'],
  ['B-33', 'Pipo', 'Beagle', 'M', '3 años', '13 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['B-34', 'Sombra', 'Pastor Holandés', 'H', '4 años', '25 kg', 'disponible', 'Detección en aeronaves', 'Sin alergias', '09 dic 2026'],
  ['B-34', 'Humo', 'Pastor Holandés', 'M', '4 años', '30 kg', 'veterinaria', 'Chequeo general', 'Sin alergias', '07 dic 2026'],
  ['B-35', 'Bella', 'Golden Retriever', 'H', '5 años', '29 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['B-36', 'Rambo', 'Pastor Alemán', 'M', '4 años', '35 kg', 'servicio', 'Detección en retenes', 'Sin alergias', '09 dic 2026'],
  ['B-37', 'Chispa', 'Springer Spaniel', 'H', '2 años', '15 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['B-38', 'Vito', 'Pastor Belga Malinois', 'M', '5 años', '31 kg', 'veterinaria', 'Vacunación', 'Sin alergias', '06 dic 2026'],
  ['B-39', 'Duquesa', 'Labrador Retriever', 'H', '6 años', '30 kg', 'disponible', 'Disponible', 'Sin alergias', '10 dic 2026'],
  ['B-40', 'Atlas', 'Pastor Alemán', 'M', '3 años', '32 kg', 'disponible', 'Búsqueda en carga', 'Sin alergias', '09 dic 2026'],
  ['B-40', 'Nube', 'Samoyedo', 'H', '2 años', '21 kg', 'servicio', 'Apoyo en paquetería', 'Sin alergias', '08 dic 2026'],
  // ---- Bloque C (1–17) ----
  ['C-01', 'Káiser', 'Pastor Belga Malinois', 'M', '4 años', '32 kg', 'servicio', 'De servicio — intervención', 'Sin alergias', '10 dic 2026'],
  ['C-02', 'Nerón', 'Rottweiler', 'M', '5 años', '50 kg', 'disponible', 'Adiestramiento de ataque', 'Control de cadera', '09 dic 2026'],
  ['C-03', 'Furia', 'Pastor Alemán', 'H', '3 años', '33 kg', 'servicio', 'De servicio — perimetral', 'Sin alergias', '10 dic 2026'],
  ['C-04', 'Titán', 'Cane Corso', 'M', '4 años', '48 kg', 'veterinaria', 'Revisión muscular', 'Dieta alta en proteína', '08 dic 2026'],
  ['C-05', 'Sombra', 'Pastor Belga Malinois', 'M', '5 años', '30 kg', 'servicio', 'De servicio — intervención', 'Sin alergias', '09 dic 2026'],
  ['C-06', 'Diana', 'Dóberman', 'H', '3 años', '34 kg', 'disponible', 'Adiestramiento de mordida', 'Sin alergias', '09 dic 2026'],
  ['C-07', 'Bruto', 'Rottweiler', 'M', '6 años', '52 kg', 'comision', 'En comisión — escolta presidencial', 'Control de cadera', '08 dic 2026'],
  ['C-08', 'Zar', 'Pastor Alemán', 'M', '4 años', '36 kg', 'disponible', 'Disponible para intervención', 'Sin alergias', '10 dic 2026'],
  ['C-09', 'Hécate', 'Pastor Belga Malinois', 'H', '3 años', '28 kg', 'disponible', 'Adiestramiento avanzado', 'Sin alergias', '09 dic 2026'],
  ['C-10', 'Goliat', 'Cane Corso', 'M', '5 años', '54 kg', 'servicio', 'De servicio — perimetral', 'Dieta especial', '08 dic 2026'],
  ['C-11', 'Ares', 'Dóberman', 'M', '4 años', '38 kg', 'servicio', 'De servicio — intervención', 'Sin alergias', '09 dic 2026'],
  ['C-12', 'Rocco', 'Rottweiler', 'M', '3 años', '47 kg', 'veterinaria', 'Postoperatorio', 'Sin alergias', '07 dic 2026'],
  ['C-13', 'Nix', 'Pastor Alemán', 'H', '5 años', '32 kg', 'disponible', 'Disponible para intervención', 'Sin alergias', '10 dic 2026'],
  ['C-14', 'Khan', 'Pastor Belga Malinois', 'M', '4 años', '31 kg', 'disponible', 'Adiestramiento de ataque', 'Sin alergias', '09 dic 2026'],
  ['C-15', 'Vulcano', 'Cane Corso', 'M', '6 años', '56 kg', 'comision', 'En comisión — escolta presidencial', 'Control articular', '08 dic 2026'],
  ['C-16', 'Bronco', 'Rottweiler', 'M', '3 años', '49 kg', 'disponible', 'Disponible para intervención', 'Sin alergias', '10 dic 2026'],
  ['C-17', 'Lince', 'Pastor Belga Malinois', 'H', '2 años', '25 kg', 'disponible', 'Fase I — impulsos', 'Sin alergias', '09 dic 2026'],
];

// Fecha de nacimiento determinista a partir de la edad aproximada (referencia: 12 dic 2026).
function nacimientoDe(edad: string, i: number) {
  const anios = parseInt(edad, 10) || 0;
  const mes = (i * 5) % 12; // 0–11
  const dia = 1 + ((i * 7) % 27);
  const fecha = new Date(2026 - anios, mes, dia);
  if (fecha > new Date(2026 - anios, 11, 12)) fecha.setFullYear(fecha.getFullYear() - 1);
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

export const PERROS: Perro[] = FILAS.map((f, i) => {
  const [canil, nombre, raza, sexo, edad, peso, estado, motivo, cuidados, rev] = f;
  const especialidad: Especialidad = canil.startsWith('C') ? 'ataque' : 'busqueda';
  return {
    id: `p${String(i + 1).padStart(3, '0')}`,
    nombre,
    raza,
    sexo: sexo === 'M' ? 'Macho' : 'Hembra',
    fechaNac: nacimientoDe(edad, i),
    peso,
    especialidad,
    estado,
    canilId: canil,
    motivo,
    cuidados,
    ultimaRevision: rev,
  };
});
