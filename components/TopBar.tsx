import { useEffect, useRef, useState } from 'react';
import { Platform, Text, View, useWindowDimensions } from 'react-native';
import { Hoja } from '@/components/ui/Hoja';
import { Btn } from '@/components/ui/Btn';
import { Paw } from '@/components/icons';
import { C, F } from '@/constants/theme';
import { ROLES, useRol } from '@/lib/roles';

type PromptEvt = Event & { prompt: () => Promise<void> };

export function TopBar() {
  const { rol, setRol, modo, usuario, cerrarSesion } = useRol();
  const [menu, setMenu] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  const prompt = useRef<PromptEvt | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const h = (e: Event) => {
      e.preventDefault();
      prompt.current = e as PromptEvt;
    };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  const instalar = () => {
    if (prompt.current) prompt.current.prompt().catch(() => {});
    else setAyuda(true);
  };

  const rolLabel = ROLES.find((r) => r.id === rol)?.label ?? '';
  const angosto = useWindowDimensions().width < 480; // celular: etiquetas cortas para que todo quepa en una fila

  return (
    <View className="flex-row items-center justify-between" style={{ gap: angosto ? 8 : 16, paddingTop: 8, paddingBottom: 24 }}>
      <View className="flex-row items-center" style={{ gap: angosto ? 10 : 16 }}>
        <View style={{ width: 40, height: 40, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
          <Paw size={22} opacity={1} />
        </View>
        <Text style={{ fontFamily: F.display, fontSize: 20, letterSpacing: 0.8, color: C.t1 }}>K-9</Text>
      </View>
      <View className="flex-row items-center" style={{ gap: 8 }}>
        {modo === 'demo' ? (
          <Btn small label={angosto ? `${rolLabel} ▾` : `Rol: ${rolLabel} ▾`} onPress={() => setMenu(true)} accessibilityLabel="Cambiar rol de la sesión" />
        ) : (
          <Btn small label={angosto ? `${rolLabel} ▾` : `${usuario?.nombre ?? ''} · ${rolLabel} ▾`} onPress={() => setMenu(true)} accessibilityLabel="Cuenta y cerrar sesión" />
        )}
        {Platform.OS === 'web' && <Btn small label={angosto ? "Instalar" : "Instalar app"} onPress={instalar} />}
      </View>

      {modo === 'supabase' ? (
        <Hoja visible={menu} onClose={() => setMenu(false)} titulo="Tu cuenta">
          <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2, marginBottom: 16 }}>
            {usuario?.email}
            {'\n'}Rol: <Text style={{ fontFamily: F.bodySemi, color: C.t1 }}>{rolLabel}</Text>
            {rol === 'usuario' ? ' (solo lectura). Pide a un administrador el rol de Veterinario o Administrador si necesitas editar.' : '.'}
          </Text>
          <Btn variant="primary" label="Cerrar sesión" onPress={() => { setMenu(false); cerrarSesion(); }} />
        </Hoja>
      ) : (
      <Hoja visible={menu} onClose={() => setMenu(false)} titulo="Sesión de prueba">
        <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.t2, marginBottom: 16 }}>
          Modo demo (sin Supabase configurado): elige el rol para ver la app como lo vería cada persona.
        </Text>
        <View style={{ gap: 8 }}>
          {ROLES.map((r) => (
            <Btn key={r.id} variant="tab" active={r.id === rol} label={r.label} onPress={() => { setRol(r.id); setMenu(false); }} />
          ))}
        </View>
      </Hoja>
      )}

      <Hoja visible={ayuda} onClose={() => setAyuda(false)} titulo="Instalar K-9">
        <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 21, color: C.t2 }}>
          En el celular abre el menú del navegador y elige «Instalar app» o «Añadir a pantalla de inicio». En iPhone usa el botón Compartir → «Añadir a inicio».
        </Text>
        <View style={{ marginTop: 16 }}><Btn variant="primary" label="Entendido" onPress={() => setAyuda(false)} /></View>
      </Hoja>
    </View>
  );
}
