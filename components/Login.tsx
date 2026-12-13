import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Btn } from '@/components/ui/Btn';
import { Entrada } from '@/components/ui/Entrada';
import { Campo } from '@/components/ui/Select';
import { Paw } from '@/components/icons';
import { C, F } from '@/constants/theme';
import { sb } from '@/lib/supabase';

const MENSAJES: Record<string, string> = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'Email not confirmed': 'Confirma tu correo antes de entrar (revisa tu bandeja).',
  'Email signups are disabled': 'El registro con correo está desactivado en Supabase. Pide a un administrador que lo active.',
  'Signups not allowed for this instance': 'El registro de cuentas nuevas está cerrado. Pide a un administrador que te cree la cuenta.',
  'User already registered': 'Ese correo ya tiene cuenta: usa «Ya tengo cuenta».',
};

// Inicio de sesión con Supabase Auth (correo + contraseña). Las cuentas nuevas entran como Usuario (solo lectura).
export function Login() {
  const [modo, setModo] = useState<'entrar' | 'crear'>('entrar');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [msg, setMsg] = useState<{ texto: string; error: boolean } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async () => {
    const cliente = sb();
    if (!cliente) return;
    if (!email.includes('@') || clave.length < 6) return setMsg({ texto: 'Escribe un correo válido y una contraseña de al menos 6 caracteres.', error: true });
    setEnviando(true);
    setMsg(null);
    const r =
      modo === 'entrar'
        ? await cliente.auth.signInWithPassword({ email: email.trim(), password: clave })
        : await cliente.auth.signUp({ email: email.trim(), password: clave, options: { data: { nombre: nombre.trim() } } });
    setEnviando(false);
    if (r.error) return setMsg({ texto: MENSAJES[r.error.message] ?? r.error.message, error: true });
    if (modo === 'crear' && !r.data.session) setMsg({ texto: 'Cuenta creada. Revisa tu correo para confirmarla y luego entra.', error: false });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient pointerEvents="none" colors={['rgba(245,158,11,0.10)', 'rgba(245,158,11,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420 }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <View style={{ width: '100%', maxWidth: 400, gap: 20 }}>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ width: 56, height: 56, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
              <Paw size={30} opacity={1} />
            </View>
            <Text style={{ fontFamily: F.display, fontSize: 56, lineHeight: 58, color: C.accent }}>K-9</Text>
            <Text style={{ fontFamily: F.body, fontSize: 14, color: C.t2, textAlign: 'center' }}>Control de caniles y entrenamiento de la unidad canina</Text>
          </View>
          <View style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 24, gap: 16 }}>
            <Text style={{ fontFamily: F.display, fontSize: 22, color: C.t1 }}>{modo === 'entrar' ? 'Iniciar sesión' : 'Crear cuenta'}</Text>
            {modo === 'crear' && (
              <Campo label="Nombre y grado"><Entrada value={nombre} onChangeText={setNombre} placeholder="Ej.: Cabo Méndez" accessibilityLabel="Nombre" /></Campo>
            )}
            <Campo label="Correo"><Entrada value={email} onChangeText={setEmail} placeholder="nombre@unidad.mil" autoCapitalize="none" keyboardType="email-address" autoComplete="email" accessibilityLabel="Correo" /></Campo>
            <Campo label="Contraseña">
              <Entrada value={clave} onChangeText={setClave} secureTextEntry placeholder="••••••••" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} accessibilityLabel="Contraseña" onSubmitEditing={enviar} />
            </Campo>
            {msg && <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 19, color: msg.error ? C.danger : C.accent }}>{msg.texto}</Text>}
            <Btn variant="primary" label={enviando ? 'Enviando…' : modo === 'entrar' ? 'Entrar' : 'Crear cuenta'} onPress={enviar} disabled={enviando} />
            <Btn
              variant="ghost"
              small
              label={modo === 'entrar' ? '¿No tienes cuenta? Crear una' : 'Ya tengo cuenta'}
              onPress={() => {
                setModo(modo === 'entrar' ? 'crear' : 'entrar');
                setMsg(null);
              }}
            />
            {modo === 'crear' && (
              <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 17, color: C.t3 }}>
                Las cuentas nuevas son de solo lectura. Un administrador asigna los roles de Veterinario o Administrador.
              </Text>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
