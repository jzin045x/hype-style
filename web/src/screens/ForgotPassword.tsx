import { useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Button, Field } from '../components';
import { useToast } from '../toast';
import { C, s } from '../theme';

export function ForgotPasswordScreen() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [simulacao, setSimulacao] = useState('');
  const [busy, setBusy] = useState(false);

  async function enviar() {
    setBusy(true);
    try {
      const resposta = await api.forgotPassword(email.trim());
      setToken(resposta.token ?? '');
      setSimulacao(resposta.simulacaoEmail ?? '');
      show(resposta.token ? 'Código demonstrativo gerado.' : resposta.message);
    } catch (err) {
      show((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[s.container, s.authWrap]}>
      <View style={s.formCard}>
        <Text style={s.formTitle}>Esqueceu a senha?</Text>
        <Text style={s.formText}>Informe seu e-mail para gerar um código de recuperação.</Text>
        <Field label="E-mail" value={email} onChangeText={setEmail} placeholder="voce@email.com" keyboardType="email-address" />
        <View style={{ marginTop: 16 }}><Button title={busy ? 'Gerando...' : 'Gerar código'} onPress={() => void enviar()} disabled={busy || !email} /></View>
        {token ? (
          <View style={{ marginTop: 22, borderWidth: 1, borderColor: C.blue, borderRadius: 10, padding: 16 }}>
            <Text style={{ color: C.blueLight, fontWeight: '800' }}>Código demonstrativo: {token}</Text>
            <Text style={[s.mutedText, { marginTop: 6, fontSize: 12 }]}>
              {simulacao || 'DEMONSTRACAO - código fictício; nenhum e-mail foi enviado.'}
            </Text>
            <Text style={[s.mutedText, { marginTop: 6, fontSize: 12 }]}>Válido por 1 hora.</Text>
            <View style={{ marginTop: 14 }}>
              <Button title="Criar nova senha" onPress={() => navigate(`/redefinir-senha?token=${token}&email=${encodeURIComponent(email)}`)} />
            </View>
          </View>
        ) : null}
        <View style={{ marginTop: 20, alignItems: 'center' }}>
          <Text style={{ color: C.blueLight }} onPress={() => navigate('/login')}>Voltar para login</Text>
        </View>
      </View>
    </View>
  );
}
