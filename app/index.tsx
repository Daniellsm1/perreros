import { useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { TopBar } from '@/components/TopBar';
import { Hero } from '@/components/Hero';
import { SearchFilters, type Filtro } from '@/components/SearchFilters';
import { BlockSection } from '@/components/BlockSection';
import { router } from 'expo-router';
import { KennelModal } from '@/components/KennelModal';
import { columnasPara } from '@/components/Masonry';
import { BLOQUES } from '@/data/mock';
import type { BloqueId, Canil, Perro } from '@/data/types';
import { C, F } from '@/constants/theme';
import { useStore } from '@/lib/store';
import { useRol } from '@/lib/roles';

const MAX_W = 1680;

export default function Inicio() {
  const { width } = useWindowDimensions();
  const { caniles, perros, perrosDe } = useStore();
  const { puedeEditar, rol } = useRol();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [activo, setActivo] = useState<BloqueId>('A');
  const [modal, setModal] = useState<Canil | null>(null);
  const scroll = useRef<ScrollView>(null);
  const mainY = useRef(0);
  const bloqueY = useRef<Record<BloqueId, number>>({ A: 0, B: 0, C: 0 });

  const angosto = width < 720;
  const padX = angosto ? 16 : 32;
  const contenido = Math.min(width, MAX_W) - padX * 2;
  const columnas = columnasPara(contenido + padX * 2);
  const gap = angosto ? 16 : 24;

  const coincide = useMemo(() => {
    const q = texto.trim().toLowerCase();
    return (p: Perro) =>
      (filtro === 'todos' || p.estado === filtro) &&
      (!q || p.nombre.toLowerCase().includes(q) || p.raza.toLowerCase().includes(q));
  }, [texto, filtro]);
  const filtrando = texto.trim() !== '' || filtro !== 'todos';

  const irA = (b: BloqueId) => {
    setActivo(b);
    scroll.current?.scrollTo({ y: mainY.current + bloqueY.current[b] - 8, animated: true });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y + 200 - mainY.current;
    const b: BloqueId = y >= bloqueY.current.C && bloqueY.current.C > 0 ? 'C' : y >= bloqueY.current.B && bloqueY.current.B > 0 ? 'B' : 'A';
    if (b !== activo) setActivo(b);
  };

  const modalBloque = BLOQUES.find((b) => b.id === modal?.bloque);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(245,158,11,0.07)', 'rgba(245,158,11,0)']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 520 }}
      />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={64}>
          <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: padX, paddingTop: angosto ? 16 : 24, paddingBottom: 64 }}>
            <TopBar />
            <Hero
              caniles={caniles.length}
              total={perros.length}
              disponibles={perros.filter((p) => p.estado === 'disponible').length}
              activo={activo}
              onTab={irA}
              onTrabajo={() => router.push('/trabajo')}
              onPersonal={rol === 'admin' ? () => router.push('/personal') : undefined}
            />
            <SearchFilters texto={texto} onTexto={setTexto} filtro={filtro} onFiltro={setFiltro} />

            <View onLayout={(e) => (mainY.current = e.nativeEvent.layout.y)}>
              {BLOQUES.map((b) => {
                const lista = caniles.filter((c) => c.bloque === b.id && (!filtrando || perrosDe(c.id).some(coincide)));
                const disp = perros.filter((p) => p.canilId.startsWith(b.id) && p.estado === 'disponible').length;
                return (
                  <BlockSection
                    key={b.id}
                    bloque={b}
                    caniles={lista}
                    perrosDe={perrosDe}
                    disponibles={disp}
                    columnas={columnas}
                    gap={gap}
                    angosto={angosto}
                    puedeEditar={puedeEditar}
                    onDetalles={setModal}
                    onAgregar={(c) => router.push(`/perro-editar?canil=${c.id}`)}
                    onLayout={(e) => (bloqueY.current[b.id] = e.nativeEvent.layout.y)}
                  />
                );
              })}
            </View>

            <View className="flex-row flex-wrap items-center justify-between" style={{ marginTop: 64, paddingTop: 24, borderTopWidth: 1, borderColor: C.line, rowGap: 8, columnGap: 16 }}>
              <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>
                <Text style={{ fontFamily: F.bodySemi, color: C.t2 }}>K-9</Text> · Perreros
              </Text>
              <Text style={{ fontFamily: F.body, fontSize: 12, color: C.t3 }}>Datos de ejemplo · solo lectura para usuarios</Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      <KennelModal canil={modal} perros={modal ? perrosDe(modal.id) : []} rolBloque={modalBloque?.rol ?? ''} onClose={() => setModal(null)} />
    </View>
  );
}
