import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { ck } from './styles';

export function CheckoutField({
  label, value, onChangeText, onBlur, placeholder, keyboardType, autoComplete,
  error, nativeID, descricao,
}: {
  label: string;
  value: string;
  onChangeText: (valor: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'numeric';
  autoComplete?: 'email' | 'name' | 'off' | 'address-line1' | 'postal-code';
  error?: string;
  nativeID: string;
  descricao?: string;
}) {
  const [focado, setFocado] = useState(false);
  const idErro = `${nativeID}-erro`;
  return (
    <View>
      <Text style={ck.rotulo}>{label}</Text>
      <TextInput
        nativeID={nativeID}
        style={[ck.input, focado && ck.inputFocado, error ? ck.inputErro : null]}
        value={value}
        onChangeText={onChangeText}
        onBlur={() => { setFocado(false); onBlur?.(); }}
        onFocus={() => setFocado(true)}
        placeholder={placeholder}
        placeholderTextColor="#7A8AA3"
        keyboardType={keyboardType}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? idErro : undefined}
      />
      {error ? <Text nativeID={idErro} role="alert" style={ck.erro}>{error}</Text> : null}
      {!error && descricao ? <Text style={ck.aviso}>{descricao}</Text> : null}
    </View>
  );
}
