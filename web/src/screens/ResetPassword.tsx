import { useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Button, Field } from '../components';
import { useToast } from '../toast';
import { s } from '../theme';

export function ResetPasswordScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const { show } = useToast();

  async function salvar() {
    if (password !== confirm) {
      show('As senhas não coincidem.', true);
      return;
    }
    setBusy(true);
    try {
      await api.resetPassword(token.trim(), password, confirm);
      show('Senha alterada! Entre com a nova senha.');
      navigate('/login');
    } catch (err) {
      show((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[s.container, s.authWrap]}>
      <View style={s.formCard}>
        <Text style={s.formTitle}>Nova senha</Text>
        <Text style={s.formText}>Digite o código recebido e escolha uma nova senha.</Text>
        <Field label="Código" value={token} onChangeText={setToken} placeholder="Código de recuperação" />
        <Field label="Nova senha" value={password} onChangeText={setPassword} placeholder="Mínimo 6 caracteres" secure />
        <Field label="Confirmar senha" value={confirm} onChangeText={setConfirm} placeholder="Repita a nova senha" secure />
        <View style={{ marginTop: 16 }}>
          <Button title={busy ? 'Salvando...' : 'Redefinir senha'} onPress={() => void salvar()} disabled={busy || !token || !password} />
        </View>
      </View>
    </View>
  );
}
