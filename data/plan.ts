// Planes de entrenamiento 2027, resumidos de los PDF de la raíz del proyecto.
// Búsqueda: "caninos antiguos.pdf" (Plan Maestro de Detección de Explosivos).
// Ataque: "Plan de Entrenamiento ... Defensa y Protección (Vigencia 2027).pdf".
import type { Especialidad } from './types';
import { hoyIso, sumarDias } from '@/lib/fechas';

export interface SemanaPlan {
  semana: number; // 0 = semana preparatoria (ataque)
  inicio: string; // lunes
  fin: string; // último día del bloque (viernes)
  etapa: string; // "Bloque I · Básico / Calibración" o "Fase I · Impulsos..."
  escenario: string;
  sustancias?: string;
  objetivo: string;
  protocolo?: string;
  ejercicios: string[];
  examen?: boolean;
}

type Fila = [inicio: string, fin: string, etapa: string, escenario: string, sustancias: string, objetivo: string, protocolo: string, ejercicios: string[], examen?: boolean];

const B1 = 'Bloque I · Básico / Calibración';
const B2 = 'Bloque II · Medio / Complejidad estructural';
const B3 = 'Bloque III · Avanzado / Discriminación';
const B4 = 'Bloque IV · Avanzado táctico / Alta presión';
const B5 = 'Bloque V · Conflictos, doble ciego y certificación';

const BUSQUEDA: Fila[] = [
  ['2027-01-04', '2027-01-08', B1, 'Vehículos livianos (sedanes / camionetas)', 'TNT / RDX (113.4 g)', 'Rutina de inspección perimetral metódica y calibración de la respuesta pasiva en ambiente automotriz.', 'Motor apagado y frío. Punto Cero a favor del viento.', ['Búsqueda perimetral antihoraria, niveles bajo y medio', 'Ocultamientos en pasos de rueda, parachoques y chasis (cajas magnéticas)', 'Set time de 30 min']],
  ['2027-01-11', '2027-01-15', B1, 'Edificaciones (habitaciones 20–100 m²)', 'ANFO / C-4 (113.4 g)', 'Patrón de búsqueda metódica en recintos cerrados sin flujos mecánicos.', 'HVAC, extractores y ventiladores apagados.', ['Búsqueda por muros de izquierda a derecha', 'Patrón en espiral dentro de habitaciones', 'Niveles bajo, medio y alto (hasta 3.0 m)']],
  ['2027-01-18', '2027-01-22', B1, 'Aeronaves y plataforma aeroportuaria', 'TNT / RDX / PETN (113.4 g)', 'Neutralizar la reactividad ante estímulos intensos y registrar aeronaves por fuera.', 'Distancia de seguridad a turbinas activas y antenas radar.', ['Desensibilización acústica y olfativa (turbinas, APU, Jet-A1)', 'Registro exterior de cola a nariz', 'Trenes de aterrizaje, pozos de ruedas y compuertas']],
  ['2027-01-25', '2027-01-29', B1, 'Paquetes, maletas, correspondencia y carga', 'Cargas variadas / muestras base', 'Olfateo puntual sobre contenedores aislados y despresurización manual.', 'Separación de elementos para evitar contaminación cruzada.', ['Pistas lineales de 5 a 10 maletas (50–80 cm)', 'Despresurización manual ("puff")', 'Evaluación diagnóstica del Bloque I'], true],
  ['2027-02-01', '2027-02-05', B2, 'Vehículos pesados (buses / furgones)', 'Pentolita / PETN (250 g)', 'Registro de vehículos colectivos, de carga y estructuras complejas.', 'Frenos asegurados, ruedas bloqueadas y motor frío.', ['Interior: cabina, pedales, ductos y bajo asientos', 'Bodegas inferiores de equipaje', 'Cargas en altura (hasta 2.5 m) y compartimento de motor frío']],
  ['2027-02-08', '2027-02-12', B2, 'Edificaciones multinivel (oficinas / escaleras)', 'Dinamita / Semtex (200 g)', 'Fijación olfativa y permanencia de la marcación en mobiliario denso.', 'Inspección visual del piso (cortantes o químicos).', ['Oficinas, auditorios, bodegas y cajas de escaleras', 'Archivadores cerrados, cielo raso y cajas eléctricas', 'Permanencia en la marcación hasta la confirmación del guía']],
  ['2027-02-15', '2027-02-19', B2, 'Aeronaves (interior cabina de pasajeros)', 'C-4 / Semtex (150 g)', 'Registro minucioso en espacios confinados y pasillos estrechos.', 'Calzado sin partes metálicas expuestas.', ['Fila por fila: asientos, bolsillos y chalecos', 'Baños, galleys y overhead bins (hasta 2.2 m)', 'Elevación asistida sin golpear paneles']],
  ['2027-02-22', '2027-02-26', B2, 'Paquetes (formaciones "L" y "U")', 'Cargas ocultas / paquetes', 'Enfoque en alineaciones densas y cargas enmascaradas.', 'Tolerancia cero al contacto físico.', ['Pistas de 15 a 25 bultos en "L" y "U"', 'Cargas en ropa, electrónicos y envases al vacío', 'Evaluación práctica del Bloque II'], true],
  ['2027-03-01', '2027-03-05', B3, 'Vehículos (tractomulas / blindados / retenes)', 'Cargas múltiples / ACPM / aceites', 'Operar en retenes con contaminantes químicos y tráfico.', 'Chaleco de alta visibilidad y señalización vial.', ['Discriminación de contaminantes automotrices', 'Dos sustancias distintas en un mismo vehículo', 'Pasadas sobre vehículos en blanco']],
  ['2027-03-08', '2027-03-12', B3, 'Edificaciones (nocturno y escombros)', 'Pentolita / pólvoras', 'Adaptarse a baja visibilidad, gradientes térmicos y estructuras colapsadas.', 'Botas tácticas y señalización lumínica en el arnés.', ['Búsqueda en baja iluminación', 'Lectura de corrientes térmicas y ventilación cruzada', 'Registro en escombros']],
  ['2027-03-15', '2027-03-19', B3, 'Aeronaves (contenedores ULD y salas públicas)', 'Hidrogeles / ANFO / pólvoras', 'Asegurar carga contenerizada y áreas públicas densas.', 'Verificar la estabilidad del apilamiento.', ['Bodegas de carga aérea, ULD y paletas', 'Helicópteros de transporte', 'Salas de abordaje y lockers con distractores']],
  ['2027-03-22', '2027-03-26', B3, 'Paquetes y carga paletizada (estibas 2.8 m)', 'Falsos positivos químicos', 'Discriminar explosivos frente a productos de olor penetrante.', 'Estibas aseguradas contra caídas.', ['Centros logísticos y estibas a doble/triple altura', 'Discriminación: fertilizantes, solventes, baterías, perfumes', 'Evaluación práctica del Bloque III'], true],
  ['2027-03-29', '2027-04-02', B4, 'Vehículos (convoyes y amenaza VBIED)', 'Cargas tácticas', 'Eficiencia en convoyes y coche-bomba bajo presión de tiempo.', 'Traílla larga / cordel de 10 a 15 m.', ['Inspección cronometrada (≤ 3–4 min livianos, ≤ 8 min tractocamión)', 'Búsqueda a distancia ante VBIED']],
  ['2027-04-05', '2027-04-09', B4, 'Edificaciones complejas (sin correa)', 'Cargas tácticas', 'Dirección táctica sin correa y direccionalidad a distancia.', 'Perímetro de seguridad y control de accesos.', ['Búsqueda off-leash en recintos conectados', 'Comandos manuales y acústicos a distancia', 'Ritmo ≤ 1.5 min por cada 10 m²']],
  ['2027-04-12', '2027-04-16', B4, 'Aeronaves y bandas en movimiento', 'Cargas tácticas', 'Amenazas en sistemas de equipaje en movimiento bajo presión.', 'Solo traílla corta sobre bandas.', ['Bandas transportadoras de equipaje', 'Carga aérea masiva cronometrada', 'Simulacro de amenaza a bordo']],
  ['2027-04-19', '2027-04-23', B4, 'Paquetes y líneas postales de flujo continuo', 'Micro-trazas (10–20 g)', 'Procesamiento masivo con micro-trazas bajo presión.', 'Calibración constante del manejo de la línea.', ['Bandas continuas y líneas postales', 'Micro-trazas, cargas de alta masa y pistas 100 % en blanco', 'Evaluación práctica del Bloque IV'], true],
  ['2027-04-26', '2027-05-07', B5, 'Muro de conflictos (todas las áreas)', 'Distractores máximos', 'Probar la firmeza de la fijación olfativa ante distracción extrema.', 'Control veterinario constante.', ['Conflicto biológico (hembras en celo a < 3 m)', 'Conflicto alimenticio y de juguetes / presa', 'Detonaciones, humo, sirenas y maquinaria']],
  ['2027-05-10', '2027-05-14', B5, 'Doble ciego I (vehículos y edificaciones)', 'Sellado', 'Auditar la validez del binomio con metodología doble ciego.', 'Guía y evaluador desconocen ubicación y cantidad.', ['Escenarios 100 % en blanco', 'Auditoría del lenguaje corporal pre-marcación']],
  ['2027-05-17', '2027-05-21', B5, 'Doble ciego II (multi-amenaza encadenada)', 'Sellado', 'Respuesta sostenida en cadenas de búsqueda complejas.', 'Signos vitales antes y después de cada bloque.', ['Vehículo → paquetería → edificación → aeronave', 'Evaluación bajo fatiga controlada', 'Auditoría de bitácoras ANSI/ASB 092']],
  ['2027-05-24', '2027-05-28', B5, 'Exámenes finales y certificación oficial', 'Todas', 'Evaluación formal ante la Junta Evaluadora.', 'Bioseguridad y bienestar animal previo a la prueba.', ['Examen integral en vehículos, edificaciones, aeronaves y paquetes', 'Obediencia y control de impulsos', 'Sensibilidad ≥ 95 % · falsas alarmas ≤ 10 % · radio ≤ 2.0 m'], true],
];

const F1 = 'Fase I · Impulsos, obediencia táctica y agilidad';
const F2 = 'Fase II · Mordida, control de suelta y defensa';
const F3 = 'Fase III · Escenarios reales, protección y transporte';
const F4 = 'Fase IV · Alta presión, pruebas a ciegas y certificación';

type FilaAtaque = [etapa: string, escenario: string, objetivo: string, ejercicios: string[], examen?: boolean];

const ATAQUE: FilaAtaque[] = [
  [F1, 'Canalización de presa y caza', 'Elevar motivación y concentración sin frustración ni fatiga.', ['Cobro, arrastre y lucha controlada (yute, manguera, cuero)', 'Bloques cortos de 5 a 10 minutos']],
  [F1, 'Motivación y superficies', 'Consolidar la motivación y la seguridad motriz.', ['Rejillas metálicas, pisos lisos y escaleras descubiertas', 'Rampas y estructuras variables']],
  [F1, 'Obediencia especializada', 'Comandos de control bajo distracción.', ['Fuss (junto) con cambios de ritmo y giros', 'Sitz (sentado) y Platz (echado) a distancia', 'Hier (llamado) con estímulos presentes']],
  [F1, 'Agilidad y evaluación de enero', 'Propiocepción y evaluación de control (≥ 85 %).', ['Túneles, vallas, empalizadas y pasarelas (hasta 2 m)', 'Secuencia de obediencia bajo distractores moderados'], true],
  [F2, 'Mordida plena sobre manga', 'Tomar el objetivo completo, firme y centrado.', ['Trabajo con figurante y manga de protección', 'Evitar mordidas superficiales o con la punta']],
  [F2, 'Mordida sobre traje integral', 'Mantener convicción y estabilidad bajo presión.', ['Presión progresiva, desplazamientos y fintas', 'Cambios de ritmo del figurante']],
  [F2, 'Suelta "Aus" y custodia', 'Liberar de inmediato y vigilar sin morder.', ['Suelta inmediata sin tironear ni mordisquear', 'Custodia activa (ladrido) o estática a distancia']],
  [F2, 'Llamado y evaluación de febrero', 'Reorientación al guía (≥ 90 % de efectividad).', ['Interrumpir la acción ante el llamado', 'Evaluación: mordida, suelta y custodia'], true],
  [F3, 'Protección del guía y escolta', 'Respuesta proporcionada ante agresión directa.', ['Activación y desactivación claras', 'Paso a custodia o Platz a la orden']],
  [F3, 'Patrullaje de instalaciones y perímetros', 'Asegurar áreas con lectura del entorno.', ['Inmuebles, pasillos, oficinas y patios', 'Acompañamiento seguro en traslados']],
  [F3, 'Vehículos y espacios confinados', 'Control y defensa en áreas reducidas.', ['Puertas de vehículos detenidos', 'Pasillos estrechos y baja visibilidad']],
  [F3, 'Bozal de impacto', 'Derribo disuasivo controlado sin mordida.', ['Embate con bozal reforzado', 'Revisar ajuste facial y obediencia tras el impacto']],
  [F4, 'Pruebas de conflicto', 'Autocontrol ante estímulos acústicos y distractores.', ['Detonaciones, tráfico, sirenas, humo y cambios de luz', 'Terceros, animales y juguetes en el área', 'Regulación emocional inmediata']],
  [F4, 'Simulacros a ciegas I', 'Lectura del canino en escenarios no anunciados.', ['El guía desconoce la secuencia del figurante']],
  [F4, 'Simulacros a ciegas II', 'Toma de decisiones bajo presión.', ['Amenazas simuladas y falsas aproximaciones', 'Órdenes a distancia']],
  [F4, 'Certificación oficial 2027', 'Ejecución ≥ 95 % y control de suelta/llamado al 100 %.', ['Ataques, llamados, sueltas y custodia', 'Cero mordidas no autorizadas'], true],
];

export const PLAN: Record<Especialidad, SemanaPlan[]> = {
  busqueda: BUSQUEDA.map(([inicio, fin, etapa, escenario, sustancias, objetivo, protocolo, ejercicios, examen], i) => ({
    semana: i + 1, inicio, fin, etapa, escenario, sustancias, objetivo, protocolo, ejercicios, examen,
  })),
  ataque: [
    {
      semana: 0,
      inicio: '2026-12-28',
      fin: '2027-01-01',
      etapa: 'Pre-ingreso · Selección y vinculación',
      escenario: 'Semana preparatoria',
      objetivo: 'Evaluación integral y enlace del binomio.',
      ejercicios: ['Días 1–3: evaluación comportamental, dental y veterinaria', 'Días 4–7: vinculación con guía y figurante'],
    },
    ...ATAQUE.map(([etapa, escenario, objetivo, ejercicios, examen], i) => {
      const inicio = sumarDias('2027-01-04', i * 7);
      return { semana: i + 1, inicio, fin: sumarDias(inicio, 4), etapa, escenario, objetivo, ejercicios, examen };
    }),
  ],
};

/** Semana del plan que contiene la fecha, o null si está fuera del plan. */
export function semanaDelPlan(esp: Especialidad, fecha: string = hoyIso()): SemanaPlan | null {
  return PLAN[esp].find((s) => fecha >= s.inicio && fecha <= sumarDias(s.fin, 2)) ?? null;
}
