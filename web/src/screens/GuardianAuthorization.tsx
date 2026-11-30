import { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, type GuardianAuthorization, type GuardianStatusResponse } from '../api';
import { Button, Field, LoadingView } from '../components';
import { useAuth } from '../auth';
import { C, s } from '../theme';

/** Só aceita destinos locais do próprio site: nunca um open redirect. */
function destinoSeguro(valor: string | null): string {
  if (!valor || !valor.startsWith('/') || valor.startsWith('//') || valor.includes('\\')) return '/checkout?demo=1';
  try {
    const url = new URL(valor, window.location.origin);
    if (url.origin !== window.location.origin) return '/checkout?demo=1';
    // O retorno da autorização sempre usa o checkout demonstrativo.
    url.searchParams.set('demo', '1');
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/checkout?demo=1';
  }
}

type AutorizacaoLocal = GuardianAuthorization & { code?: string; emailSimulado?: string };

export function GuardianAuthorizationScreen() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const redirect = destinoSeguro(new URLSearchParams(search).get('redirect'));
  const { refreshUser } = useAuth();

  const [status, setStatus] = useState<GuardianStatusResponse | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [autorizacao, setAutorizacao] = useState<AutorizacaoLocal | null>(null);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let ativo = true;
    api.guardianAuthorizationStatus()
      .then((resposta) => {
        if (!ativo) return;
        setStatus(resposta);
        if (resposta.authorization) {
          setAutorizacao(resposta.authorization);
          if (resposta.authorization.status !== 'confirmed') {
            setNome(resposta.authorization.guardianName);
            setEmail(resposta.authorization.guardianEmail);
          }
        }
      })
      .catch((falha: Error) => { if (ativo) setErro(falha.message); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  async function gerar() {
    if (busy) return;
    setErro('');
    if (!nome.trim() || !email.trim()) {
      setErro('Informe o nome e o e-mail do responsável.');
      return;
    }
    setBusy(true);
    try {
      const resposta = await api.createGuardianAuthorization({
        guardianName: nome.trim(),
        guardianEmail: email.trim(),
      });
      setAutorizacao(resposta);
      setCodigo('');
      setCopiado(false);
      setStatus((atual) => atual ? { ...atual, needsGuardianAuthorization: true } : atual);
    } catch (falha) {
      setErro((falha as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copiarCodigo() {
    if (!autorizacao?.code) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('área de transferência indisponível');
      await navigator.clipboard.writeText(autorizacao.code);
      setCopiado(true);
    } catch {
      setErro('Copie o código selecionando o texto destacado acima.');
    }
  }

  async function confirmar() {
    if (busy || !autorizacao) return;
    setErro('');
    if (!codigo.trim()) {
      setErro('Digite o código mostrado na tela.');
      return;
    }
    setBusy(true);
    try {
      const resposta = await api.confirmGuardianAuthorization(autorizacao.id, codigo.trim());
      setAutorizacao(resposta);
      setStatus((atual) => atual ? { ...atual, authorization: resposta, needsGuardianAuthorization: false } : atual);
      await refreshUser();
    } catch (falha) {
      setErro((falha as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (carregando) {
    return <View style={[s.container, { paddingVertical: 80 }]}><LoadingView /></View>;
  }

  const confirmada = autorizacao?.status === 'confirmed';
  const semData = Boolean(status?.missingBirthDate);
  const pendente = Boolean(status?.needsGuardianAuthorization) && !confirmada;
  const codigoAtivo = autorizacao?.status === 'pending' && Boolean(autorizacao.code);

  return (
    <ScrollView nativeID="hs-guardian-page" contentContainerStyle={[s.container, { paddingTop: 50, paddingBottom: 70 }]}>
      <Text style={s.eyebrow}>HYPE STYLE / Segurança para menores</Text>
      <Text style={s.pageTitle}>AUTORIZAÇÃO DO RESPONSÁVEL</Text>
      <Text style={[s.pageText, { maxWidth: 720 }]}>
        Compras de pessoas com menos de 18 anos só são liberadas após a confirmação do responsável legal.
      </Text>
      <Text nativeID="hs-guardian-aviso" style={[s.formText, { color: C.blueLight, fontSize: 13, lineHeight: 19, maxWidth: 720 }]}>
        DEMONSTRAÇÃO ACADÊMICA: nenhum e-mail, pagamento, compra ou autorização legal real é criado. Use apenas na apresentação do TCC.
      </Text>

      <View nativeID="hs-guardian-card" style={[s.formCard, { marginTop: 24, maxWidth: 620 }]}>
        {semData ? (
          <>
            <Text style={[s.formTitle, { fontSize: 22 }]}>Complete sua data de nascimento</Text>
            <Text style={[s.formText, { marginTop: 10 }]}>
              Não podemos considerar que você é maior de 18 anos sem a data de nascimento. Ela fica no seu perfil e é usada apenas para verificar a idade.
            </Text>
            <View style={{ marginTop: 20 }}>
              <Button title="Ir para o perfil" onPress={() => navigate('/perfil')} />
            </View>
          </>
        ) : confirmada ? (
          <>
            <Text style={[s.formTitle, { fontSize: 22 }]}>AUTORIZAÇÃO CONFIRMADA</Text>
            <Text style={[s.formText, { marginTop: 10 }]}>
              Confirmação simulada neste dispositivo para {autorizacao?.guardianName}.
              Nenhum pedido, pagamento ou consentimento legal real foi criado.
            </Text>
            <View style={{ marginTop: 20 }}>
              <Button title="Voltar ao checkout" onPress={() => navigate(redirect)} />
            </View>
          </>
        ) : !pendente ? (
          <>
            <Text style={[s.formTitle, { fontSize: 22 }]}>Nenhuma autorização necessária</Text>
            <Text style={[s.formText, { marginTop: 10 }]}>
              Sua conta não precisa de autorização do responsável para continuar.
            </Text>
            <View style={{ marginTop: 20 }}>
              <Button title="Voltar ao checkout" onPress={() => navigate(redirect)} />
            </View>
          </>
        ) : (
          <>
            <Text style={[s.formTitle, { fontSize: 22 }]}>1. Dados do responsável</Text>
            <Text style={[s.formText, { marginTop: 8 }]}>
              O nome e o e-mail aparecem apenas nesta simulação. O CPF não é necessário e não é armazenado nesta demonstração.
            </Text>
            <View style={{ marginTop: 16 }}>
              <Field label="Nome completo do responsável" value={nome} onChangeText={setNome} placeholder="Nome do responsável legal" autoComplete="off" />
              <Field label="E-mail do responsável" value={email} onChangeText={setEmail} placeholder="responsavel@email.com" keyboardType="email-address" autoComplete="off" />
            </View>

            <View style={{ marginTop: 6 }}>
              <Button
                title={busy ? 'Gerando...' : autorizacao?.code ? 'Gerar novo código' : 'Gerar código de autorização'}
                onPress={() => void gerar()}
                disabled={busy}
              />
            </View>

            {autorizacao?.status === 'pending' ? (
              <View nativeID="hs-guardian-code-box" style={{ marginTop: 24, borderWidth: 1, borderColor: 'rgba(96,165,250,0.42)', borderRadius: 14, padding: 18 }}>
                <Text style={[s.label, { marginBottom: 8 }]}>2. Código de uso único</Text>
                {codigoAtivo ? (
                  <>
                    <View style={{ backgroundColor: 'rgba(3,8,20,0.88)', borderWidth: 1, borderColor: '#1E3A6B', borderRadius: 12, paddingVertical: 16, alignItems: 'center' }}>
                      <Text
                        nativeID="hs-guardian-codigo"
                        selectable
                        style={{ color: C.blueLight, fontSize: 28, fontWeight: '900', letterSpacing: 7 }}
                      >
                        {autorizacao.code}
                      </Text>
                    </View>
                    <TouchableOpacity
                      testID="hs-guardian-copiar"
                      accessibilityRole="button"
                      onPress={() => void copiarCodigo()}
                      style={[s.btn, s.btnOutline, { marginTop: 10 }]}
                    >
                      <Text style={[s.btnText, s.btnOutlineText]}>{copiado ? 'Código copiado' : 'Copiar código'}</Text>
                    </TouchableOpacity>
                    {autorizacao?.emailSimulado ? (
                      <Text style={[s.mutedText, { marginTop: 8, fontSize: 12 }]}>
                        {autorizacao.emailSimulado}
                      </Text>
                    ) : null}
                    <Text style={[s.mutedText, { marginTop: 10, fontSize: 12 }]}>
                      Nenhuma mensagem real foi enviada. Mostre este código ao responsável e digite-o abaixo; ele expira em 30 minutos e é invalidado ao gerar outro.
                    </Text>
                    <View style={{ marginTop: 16 }}>
                      <Field label="Código digitado pelo responsável (simulação)" value={codigo} onChangeText={(valor) => setCodigo(valor.toUpperCase())} placeholder="CÓDIGO DE 8 CARACTERES" autoComplete="off" />
                    </View>
                    <View style={{ marginTop: 6 }}>
                      <Button title={busy ? 'Confirmando...' : 'Simular aprovação do responsável'} onPress={() => void confirmar()} disabled={busy || !codigo.trim()} />
                    </View>
                  </>
                ) : (
                  <Text style={[s.mutedText, { fontSize: 12 }]}>
                    O código anterior não está mais visível nesta tela. Gere um novo código para continuar.
                  </Text>
                )}
              </View>
            ) : null}

            {erro ? (
              <Text nativeID="hs-guardian-erro" accessibilityRole="alert" style={{ color: C.blueLight, fontSize: 13, marginTop: 16 }}>
                {erro}
              </Text>
            ) : null}

            <TouchableOpacity onPress={() => navigate(redirect)} accessibilityRole="link" style={{ marginTop: 24, alignItems: 'center' }}>
              <Text style={{ color: C.blueLight, fontSize: 13 }}>Voltar ao checkout sem concluir</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}
