import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, s } from './theme';

interface Toast {
  id: number;
  message: string;
  error: boolean;
}

interface ToastContextValue {
  show: (message: string, error?: boolean) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);

  const show = useCallback((message: string, error = false) => {
    const id = nextId++;
    setToast({ id, message, error });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3500);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <View accessibilityRole="alert" style={[s.toast, toast.error && styles.error]}>
          <Text style={s.toastText}>{toast.message}</Text>
        </View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  error: { backgroundColor: '#2A1418', borderColor: C.danger },
});

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast deve ser usado dentro de ToastProvider');
  return context;
}
