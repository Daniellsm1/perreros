// Tipos del dominio. Reflejan las futuras tablas de Supabase (ver CLAUDE.md → Modelo de datos).

export type Rol = 'admin' | 'veterinario' | 'usuario';

export type BloqueId = 'A' | 'B' | 'C';
export type Ubicacion = 'delantera' | 'trasera' | null;
export type Especialidad = 'busqueda' | 'ataque';

export type EstadoPerro = 'disponible' | 'servicio' | 'veterinaria' | 'comision';

export interface Canil {
  id: string; // ej. "A-01", "B-21", "C-05"
  bloque: BloqueId;
  numero: number; // A 1–20, B 21–40, C 1–17
  ubicacion: Ubicacion; // C no tiene frente/trasera
  capacidad: 1 | 2; // A y B admiten 2 perros
  altura: number; // alto visual de la tarjeta (efecto masonry)
}

export interface Perro {
  id: string;
  nombre: string;
  raza: string;
  sexo: 'Macho' | 'Hembra';
  fechaNac: string; // 'YYYY-MM-DD'; la edad se calcula con edadDe()
  peso: string;
  especialidad: Especialidad;
  estado: EstadoPerro;
  canilId: string;
  motivo: string;
  cuidados: string;
  ultimaRevision: string;
  guia?: string;
  microchip?: string;
}

export interface Bloque {
  id: BloqueId;
  nombre: string;
  especialidad: Especialidad;
  rol: string; // etiqueta visible
}

export type EstadoDia = 'trabaja' | 'descanso' | 'veterinaria' | 'servicio' | 'comision';

export interface RegistroVet {
  id: string;
  perroId: string;
  fecha: string;
  peso: string;
  temperatura: number; // °C — alerta > 39.5
  vacunas: string;
  desparasitacion: string;
  observaciones: string;
  veterinario: string;
}

export interface EntradaBitacora {
  id: string;
  perroId: string;
  fecha: string;
  ejercicios: { nombre: string; nivel: import('./plantillas').NivelId }[];
  horasOlfativo: number;
  ciclos?: number; // ciclos de trabajo (CDC) o bloques (ataque)
  tempCorporal: number;
  observaciones: string;
}
