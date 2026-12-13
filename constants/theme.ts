import type { EstadoDia, EstadoPerro } from '@/data/types';

// Tokens del diseño (canvas K-9). Un solo color de acento.
export const C = {
  bg: '#0A0A0C',
  card: '#121316',
  card2: '#15171B',
  line: '#1F2229',
  t1: '#F4F4F5',
  t2: '#B4B5BD',
  t3: '#9A9BA5',
  accent: '#F59E0B',
  danger: '#F26A6A',
  accentSoft: 'rgba(245,158,11,0.16)',
} as const;

// Tipografías: Space Grotesk (títulos) + Inter (texto). Máximo 2.
export const F = {
  display: 'SpaceGrotesk_700Bold',
  displaySemi: 'SpaceGrotesk_600SemiBold',
  body: 'Inter_400Regular',
  bodyMed: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
} as const;

export const ESTADOS: Record<EstadoPerro, { label: string; ocupado: boolean }> = {
  disponible: { label: 'Disponible', ocupado: false },
  servicio: { label: 'Servicio', ocupado: true },
  veterinaria: { label: 'Veterinaria', ocupado: true },
  comision: { label: 'Comisión', ocupado: true },
};

export const ESTADOS_DIA: Record<EstadoDia, { label: string; color: string }> = {
  trabaja: { label: 'Trabaja', color: C.accent },
  servicio: { label: 'Servicio', color: C.danger },
  veterinaria: { label: 'Veterinaria', color: C.danger },
  comision: { label: 'Comisión', color: C.danger },
  descanso: { label: 'Descanso', color: C.t3 },
};

export const colorEstado = (e: EstadoPerro) => (ESTADOS[e].ocupado ? C.danger : C.accent);
