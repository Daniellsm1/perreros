import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Login } from '@/components/Login';
import { AvisoError } from '@/components/AvisoError';
import { RolProvider, useRol } from '@/lib/roles';
import { StoreProvider } from '@/lib/store';
import { C } from '@/constants/theme';

export default function RootLayout() {
  const [ok] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold });
  // En web el HTML estático no conoce el ancho de pantalla: se pinta tras montar para evitar errores de hidratación.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  if (!ok || !montado) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <RolProvider>
      <StatusBar style="light" />
      <Puerta />
    </RolProvider>
  );
}

// Con Supabase: pide iniciar sesión antes de mostrar la app. En modo demo entra directo.
function Puerta() {
  const { modo, cargando, usuario } = useRol();
  if (modo === 'supabase' && cargando) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (modo === 'supabase' && !usuario) return <Login />;
  return (
    <StoreProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
      <AvisoError />
    </StoreProvider>
  );
}
