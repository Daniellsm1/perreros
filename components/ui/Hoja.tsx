import type { ReactNode } from 'react';
import { Modal, Pressable, Text } from 'react-native';
import { C, F } from '@/constants/theme';

// Ventana pequeña centrada (selector de rol, ayuda, elegir estado de un día…).
export function Hoja({ visible, onClose, titulo, children }: { visible: boolean; onClose: () => void; titulo: string; children: ReactNode }) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityLabel="Cerrar" className="flex-1 items-center justify-center p-6" style={{ backgroundColor: 'rgba(5,5,7,0.74)' }}>
        <Pressable onPress={() => {}} accessibilityRole="none" style={{ width: '100%', maxWidth: 400, padding: 24, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card }}>
          <Text style={{ fontFamily: F.display, fontSize: 20, color: C.t1, marginBottom: 12 }}>{titulo}</Text>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
