import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { C, ESTADOS_DIA, F } from '@/constants/theme';
import type { EstadoDia } from '@/data/types';
import type { Evaluacion } from '@/data/plantillas';
import { linea, radar, type Eje } from '@/lib/graficas';

const colorPct = (pct: number) => (pct >= 85 ? C.accent : pct < 70 ? C.danger : C.t2);

/** Radar por criterio: ejes numerados y leyenda debajo (los nombres no caben en el gráfico en celular). */
export function Radar({ ejes }: { ejes: Eje[] }) {
  const [ancho, setAncho] = useState(0);
  const size = Math.min(ancho, 320);
  const g = size ? radar(ejes, size, 30) : null;
  return (
    <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)} style={{ gap: 16 }}>
      {g && (
        <View style={{ alignItems: 'center' }} accessibilityLabel={`Radar: ${ejes.map((e) => `${e.label} ${e.pct} %`).join(', ')}`}>
          <Svg width={size} height={size}>
            {g.anillos.map((a, i) => <Polygon key={i} points={a} fill="none" stroke={C.line} strokeWidth={1} />)}
            {g.rayos.map((p, i) => <Line key={i} x1={g.cx} y1={g.cy} x2={p.x} y2={p.y} stroke={C.line} strokeWidth={1} />)}
            <Polygon points={g.umbral} fill="none" stroke={C.accent} strokeOpacity={0.5} strokeDasharray="4 4" strokeWidth={1} />
            <Polygon points={g.poligonoTxt} fill={C.accent} fillOpacity={0.18} stroke={C.accent} strokeWidth={2} />
            {g.poligono.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={4} fill={colorPct(ejes[i].pct)} />)}
            {g.etiquetas.map((e, i) => (
              <SvgText key={i} x={e.x} y={e.y + 4} textAnchor={e.ancla} fill={C.t1} fontSize={13} fontFamily={F.displaySemi}>
                {i + 1}
              </SvgText>
            ))}
          </Svg>
        </View>
      )}
      <View style={{ gap: 8 }}>
        {ejes.map((e, i) => (
          <View key={e.label} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Text style={{ width: 18, fontFamily: F.displaySemi, fontSize: 13, color: C.t3 }}>{i + 1}</Text>
            <Text style={{ flex: 1, fontFamily: F.body, fontSize: 13, color: C.t1 }}>{e.label}</Text>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 13, color: colorPct(e.pct) }}>{e.pct} %</Text>
          </View>
        ))}
        <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>Línea punteada: 85 % (fortaleza).</Text>
      </View>
    </View>
  );
}

/** Evolución del puntaje total por semana, escala 40–100, con línea del mínimo apto. */
export function LineaEvolucion({ evs }: { evs: Evaluacion[] }) {
  const [ancho, setAncho] = useState(0);
  const h = 200;
  const g = ancho ? linea(evs, ancho, h) : null;
  return (
    <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)} accessibilityLabel={`Evolución: ${evs.map((e) => `semana ${e.semana}`).join(', ')}`}>
      {g && (
        <Svg width={ancho} height={h}>
          {g.guias.map((l) => (
            <G key={l.v}>
              <Line x1={g.izq} x2={g.der} y1={l.y} y2={l.y} stroke={C.line} strokeWidth={1} />
              <SvgText x={g.izq - 8} y={l.y + 4} textAnchor="end" fill={C.t3} fontSize={11} fontFamily={F.body}>{l.v}</SvgText>
            </G>
          ))}
          <Line x1={g.izq} x2={g.der} y1={g.umbralY} y2={g.umbralY} stroke={C.accent} strokeOpacity={0.7} strokeDasharray="5 5" strokeWidth={1} />
          <Path d={g.area} fill={C.accent} fillOpacity={0.08} />
          <Path d={g.path} stroke={C.t2} strokeWidth={2} fill="none" />
          {g.pts.map((p, i) => (
            <G key={i}>
              <Circle cx={p.x} cy={p.y} r={5} fill={p.apto ? C.accent : C.danger} stroke={C.card} strokeWidth={2} />
              <SvgText x={p.x} y={p.y - 10} textAnchor="middle" fill={C.t1} fontSize={12} fontFamily={F.bodySemi}>{p.total}</SvgText>
              <SvgText x={p.x} y={h - 8} textAnchor="middle" fill={C.t3} fontSize={11} fontFamily={F.bodySemi}>S{p.semana}</SvgText>
            </G>
          ))}
        </Svg>
      )}
    </View>
  );
}

export interface DiaSemana { fecha: string; etiqueta: string; estado: EstadoDia; laboral: boolean; horas?: number }

/** Semana de trabajo: una columna por día, color según el estado y altura según las horas olfativas de la bitácora. */
export function SemanaTrabajo({ dias }: { dias: DiaSemana[] }) {
  const ALTO = 132;
  const max = Math.max(4, ...dias.map((d) => d.horas ?? 0));
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: ALTO + 22 }} accessibilityLabel={dias.map((d) => `${d.etiqueta}: ${ESTADOS_DIA[d.estado].label}${d.horas != null ? `, ${d.horas} h` : ''}`).join('; ')}>
        {dias.map((d) => {
          const info = ESTADOS_DIA[d.estado];
          const conHoras = d.horas != null && d.horas > 0;
          const alto = !d.laboral ? 10 : conHoras ? Math.max(18, (d.horas! / max) * ALTO) : ALTO * 0.5;
          return (
            <View key={d.fecha} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 6, opacity: d.laboral ? 1 : 0.4 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.bodySemi, fontSize: 11, color: d.laboral ? C.t2 : C.t3 }}>
                {!d.laboral ? '' : conHoras ? `${d.horas} h` : d.estado === 'trabaja' ? 's/bit.' : ''}
              </Text>
              <View style={{ width: '100%', maxWidth: 56, height: alto, borderRadius: 8, backgroundColor: info.color, opacity: d.estado === 'trabaja' ? (conHoras ? 1 : 0.45) : 0.75 }} />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {dias.map((d) => (
          <View key={d.fecha} style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: F.bodySemi, fontSize: 12, color: d.laboral ? C.t1 : C.t3 }}>{d.etiqueta}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.body, fontSize: 10, color: C.t3 }}>{ESTADOS_DIA[d.estado].label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
