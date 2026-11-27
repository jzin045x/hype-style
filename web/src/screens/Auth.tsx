import { useState } from 'react';
import { ActivityIndicator, Image, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { useToast } from '../toast';
import { C, s } from '../theme';
import { dataBRParaISO, dataBRValida, mascararDataBR } from '../dateBR';

/** Ícones em SVG (azuis): nenhum elemento da tela usa vermelho. */
const ICONE_EMAIL = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='%2360A5FA'%20stroke-width='1.8'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Crect%20x='3'%20y='5'%20width='18'%20height='14'%20rx='2'/%3E%3Cpath%20d='m3%207%209%206%209-6'/%3E%3C/svg%3E";
const ICONE_USUARIO = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='%2360A5FA'%20stroke-width='1.8'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Ccircle%20cx='12'%20cy='8'%20r='4'/%3E%3Cpath%20d='M4%2021a8%208%200%2001%2016%200'/%3E%3C/svg%3E";
const ICONE_CADEADO = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='%2360A5FA'%20stroke-width='1.8'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Crect%20x='4'%20y='10'%20width='16'%20height='11'%20rx='2'/%3E%3Cpath%20d='M8%2010V7a4%204%200%2001%208%200v3'/%3E%3Ccircle%20cx='12'%20cy='15.5'%20r='1.2'/%3E%3C/svg%3E";
const ICONE_OLHO = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='%237DD3FC'%20stroke-width='1.8'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Cpath%20d='M2%2012s3.6-6%2010-6%2010%206%2010%206-3.6%206-10%206-10-6-10-6Z'/%3E%3Ccircle%20cx='12'%20cy='12'%20r='3'/%3E%3C/svg%3E";
const ICONE_OLHO_FECHADO = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='%237DD3FC'%20stroke-width='1.8'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Cpath%20d='M3%203l18%2018'/%3E%3Cpath%20d='M10.6%206.2A10.8%2010.8%200%2001%2012%206c6.4%200%2010%206%2010%206a17%2017%200%2001-3.2%203.8'/%3E%3Cpath%20d='M6.3%208.3A17%2017%200%2000%202%2012s3.6%206%2010%206a10.7%2010.7%200%20003.5-.6'/%3E%3Cpath%20d='M9.9%209.9a3%203%200%20004.2%204.2'/%3E%3C/svg%3E";
const ICONE_INFO = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='%2393C5FD'%20stroke-width='1.8'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Ccircle%20cx='12'%20cy='12'%20r='9'/%3E%3Cpath%20d='M12%2011v5'/%3E%3Cpath%20d='M12%208h.01'/%3E%3C/svg%3E";
const ICONE_CALENDARIO = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2024%2024'%20fill='none'%20stroke='%2360A5FA'%20stroke-width='1.8'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Crect%20x='3'%20y='5'%20width='18'%20height='16'%20rx='2'/%3E%3Cpath%20d='M16%203v4M8%203v4M3%2011h18'/%3E%3C/svg%3E";

/** Só aceita caminhos locais do próprio site: nunca um destino externo (open redirect). */
function destinoSeguro(valor: string | null): string {
  if (!valor || !valor.startsWith('/') || valor.startsWith('//') || valor.includes('\\')) return '/';
  try {
    const url = new URL(valor, window.location.origin);
    if (url.origin !== window.location.origin) return '/';
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
}

type CampoProps = {
  id: string;
  label: string;
  icon: string;
  value: string;
  onChangeText: (valor: string) => void;
  placeholder?: string;
  secure?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric';
  autoComplete?: 'email' | 'password' | 'new-password' | 'name' | 'off';
  onSubmitEditing?: () => void;
  olho?: { visivel: boolean; onPress: () => void };
};

function CampoNeon({ id, label, icon, value, onChangeText, placeholder, secure, keyboardType, autoComplete, onSubmitEditing, olho }: CampoProps) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ color: C.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 7 }}>
        {label}
      </Text>
      <View
        nativeID={id}
        testID="hs-auth-campo"
        style={{
          flexDirection: 'row', alignItems: 'center', minHeight: 52,
          backgroundColor: 'rgba(3,8,20,0.88)', borderWidth: 1, borderColor: '#1E3A6B',
          borderRadius: 12, paddingHorizontal: 13,
        }}
      >
        <Image
          source={{ uri: icon }}
          style={{ width: 19, height: 19, marginRight: 10 }}
          resizeMode="contain"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
        <TextInput
          nativeID={`${id}-input`}
          style={{
            flex: 1, color: C.white, fontSize: 15, paddingVertical: 0,
            borderWidth: 0, backgroundColor: 'transparent', minHeight: 48,
          }}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#6B8AB8"
          secureTextEntry={Boolean(secure && !olho?.visivel)}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          accessibilityLabel={label}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={onSubmitEditing ? 'done' : 'next'}
        />
        {olho ? (
          <TouchableOpacity
            nativeID={`${id}-olho`}
            testID="hs-auth-olho"
            onPress={olho.onPress}
            accessibilityRole="button"
            accessibilityLabel={olho.visivel ? 'Ocultar senha' : 'Mostrar senha'}
            accessibilityState={{ checked: olho.visivel }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 10 }}
          >
            <Image
              source={{ uri: olho.visivel ? ICONE_OLHO : ICONE_OLHO_FECHADO }}
              style={{ width: 20, height: 20 }}
              resizeMode="contain"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

export function AuthScreen({ mode }: { mode: 'login' | 'register' | 'admin' }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const isAdmin = mode === 'admin';
  const solicitado = destinoSeguro(new URLSearchParams(search).get('redirect'));
  const redirect = isAdmin && solicitado === '/' ? '/admin' : solicitado;
  const { login, adminLogin, register } = useAuth();
  const { show } = useToast();

  const [lembrar, setLembrar] = useState(() => {
    try {
      return window.localStorage.getItem('hypestyle_lembrar_email') === '1';
    } catch {
      return false;
    }
  });
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [email, setEmail] = useState(() => {
    try {
      return window.localStorage.getItem('hypestyle_lembrar_email') === '1'
        ? window.localStorage.getItem('hypestyle_email_lembrado') ?? ''
        : '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [alertas, setAlertas] = useState(false);
  const [idoso, setIdoso] = useState(false);
  const [deficienteFisico, setDeficienteFisico] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Admin e login compartilham o mesmo fluxo de credenciais; só o cadastro tem termos e confirmação.
  const isLogin = mode !== 'register';

  function salvarEmailLembrado() {
    try {
      if (lembrar) {
        window.localStorage.setItem('hypestyle_email_lembrado', email.trim());
        window.localStorage.setItem('hypestyle_lembrar_email', '1');
      } else {
        window.localStorage.removeItem('hypestyle_email_lembrado');
        window.localStorage.removeItem('hypestyle_lembrar_email');
      }
    } catch {
      // localStorage indisponível não interfere na autenticação
    }
  }

  async function submit() {
    if (busy) return;
    setError('');
    if (!isLogin && password !== confirm) {
      setError('As senhas não coincidem.');
      return;
    }
    if (!isLogin && !aceitouTermos) {
      setError('Aceite os termos e condições para continuar.');
      return;
    }
    if (!isLogin && !dataBRValida(birthDate.trim())) {
      setError('Informe uma data de nascimento válida no formato 00/00/0000.');
      return;
    }
    setBusy(true);
    try {
      if (isAdmin) {
        await adminLogin(email.trim(), password);
        show('Acesso administrativo liberado.');
      } else if (isLogin) {
        await login(email.trim(), password);
        show('Login realizado com sucesso.');
      } else {
        await register(name.trim(), email.trim(), password, alertas, {
          isElderly: idoso,
          isDisabled: deficienteFisico,
          birthDate: dataBRParaISO(birthDate.trim()),
        });
        show('Conta criada com sucesso!');
      }
      salvarEmailLembrado();
      navigate(redirect);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const desabilitado = busy || !email || !password || (!isLogin && (!name || !confirm || !birthDate));
  const rotulo = isAdmin ? 'Abrir painel Admin' : isLogin ? 'Entrar na conta' : 'Criar acesso tático';
  const titulo = isAdmin ? 'ACESSO ADMIN' : isLogin ? 'ENTRAR' : 'CRIAR CONTA';
  const subtitulo = isAdmin
    ? 'Área restrita: entre com a conta autorizada para abrir o painel.'
    : isLogin
      ? 'Acesse sua conta para acompanhar pedidos e comprar.'
      : 'Junte-se à HYPE STYLE e comece a colecionar atitude.';
  const olho = { visivel: mostrarSenha, onPress: () => setMostrarSenha((valor) => !valor) };

  return (
    <View
      nativeID="hs-auth-scene"
      style={{
        flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 44, paddingHorizontal: 16, minHeight: '100%' as unknown as number,
        position: 'relative', overflow: 'hidden',
      }}
    >
      {/* Energia azul e lobos sutis nas laterais: apenas decoração, ignorada por leitores de tela. */}
      <View nativeID="hs-auth-glow-esq" style={{ position: 'absolute', left: -150, top: '12%' as unknown as number, width: 360, height: 360, borderRadius: 180 }} importantForAccessibility="no-hide-descendants" />
      <View nativeID="hs-auth-glow-dir" style={{ position: 'absolute', right: -150, bottom: '6%' as unknown as number, width: 360, height: 360, borderRadius: 180 }} importantForAccessibility="no-hide-descendants" />
      <Image
        nativeID="hs-auth-lobo-esq"
        source={{ uri: '/logo-oficial-transparente.png' }}
        resizeMode="contain"
        style={{ position: 'absolute', left: -90, bottom: -40, width: 320, height: 320 }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      <Image
        nativeID="hs-auth-lobo-dir"
        source={{ uri: '/logo-oficial-transparente.png' }}
        resizeMode="contain"
        style={{ position: 'absolute', right: -90, bottom: -40, width: 320, height: 320 }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />

      <View
        nativeID="hs-auth-card"
        style={{
          width: '100%', maxWidth: 460, backgroundColor: 'rgba(11,16,28,0.96)',
          borderWidth: 1, borderColor: 'rgba(96,165,250,0.42)', borderRadius: 18,
          padding: 36, position: 'relative', zIndex: 3,
        }}
      >
        <View nativeID="hs-auth-acento" style={{ position: 'absolute', top: 0, left: 32, right: 32, height: 2, borderRadius: 2 }} importantForAccessibility="no-hide-descendants" />

        <Image
          nativeID="hs-auth-logo"
          source={{ uri: '/logo-oficial-transparente.png' }}
          style={{ width: 88, height: 88, alignSelf: 'center', marginBottom: 14 }}
          resizeMode="contain"
          accessibilityLabel="Logotipo oficial HYPE STYLE"
        />
        <Text
          nativeID="hs-auth-titulo"
          style={[
            s.formTitle,
            {
              textAlign: 'center', fontSize: 30, marginBottom: 8,
              textShadowColor: 'rgba(59,130,246,0.35)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10,
            },
          ]}
        >
          {titulo}
        </Text>
        <Text nativeID="hs-auth-subtitulo" style={[s.formText, { textAlign: 'center', color: C.muted, fontSize: 12.5, lineHeight: 19, marginBottom: 24 }]}>
          {subtitulo}
        </Text>

        {error ? (
          <View
            nativeID="hs-auth-erro"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{
              flexDirection: 'row', alignItems: 'center', gap: 10,
              backgroundColor: 'rgba(14,35,74,0.85)', borderWidth: 1, borderColor: '#3B82F6',
              borderRadius: 12, paddingVertical: 11, paddingHorizontal: 14, marginBottom: 18,
            }}
          >
            <Image source={{ uri: ICONE_INFO }} style={{ width: 18, height: 18 }} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
            <Text style={{ flex: 1, color: '#BFDBFE', fontSize: 13, lineHeight: 18 }}>{error}</Text>
          </View>
        ) : null}

        {!isLogin ? (
          <CampoNeon
            id="hs-auth-campo-nome"
            label="Nome completo"
            icon={ICONE_USUARIO}
            value={name}
            onChangeText={setName}
            placeholder="Seu nome"
            autoComplete="name"
          />
        ) : null}

        {!isLogin ? (
          <CampoNeon
            id="hs-auth-campo-nascimento"
            label="Data de nascimento"
            icon={ICONE_CALENDARIO}
            value={birthDate}
            onChangeText={(valor) => setBirthDate(mascararDataBR(valor))}
            placeholder="00/00/0000"
            keyboardType="numeric"
            autoComplete="off"
          />
        ) : null}

        <CampoNeon
          id="hs-auth-campo-email"
          label="E-mail"
          icon={ICONE_EMAIL}
          value={email}
          onChangeText={setEmail}
          placeholder="voce@email.com"
          keyboardType="email-address"
          autoComplete={isLogin ? 'email' : 'off'}
        />

        <CampoNeon
          id="hs-auth-campo-senha"
          label="Senha"
          icon={ICONE_CADEADO}
          value={password}
          onChangeText={setPassword}
          placeholder={isLogin ? 'Sua senha' : 'Mínimo 6 caracteres'}
          secure
          autoComplete={isLogin ? 'password' : 'new-password'}
          onSubmitEditing={isLogin || isAdmin ? () => void submit() : undefined}
          olho={olho}
        />

        {!isLogin ? (
          <CampoNeon
            id="hs-auth-campo-confirmar"
            label="Confirmar senha"
            icon={ICONE_CADEADO}
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Repita sua senha"
            secure
            autoComplete="new-password"
            olho={olho}
          />
        ) : null}

        {!isLogin ? (
          <View style={{ marginTop: 6 }}>
            <TouchableOpacity onPress={() => setAceitouTermos(!aceitouTermos)} accessibilityRole="checkbox" accessibilityState={{ checked: aceitouTermos }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}>
              <Text style={{ color: aceitouTermos ? C.blueLight : C.muted, fontSize: 16 }}>{aceitouTermos ? '☑' : '☐'}</Text>
              <Text style={{ color: C.white, fontSize: 12 }}>Aceito os termos e condições da HYPE STYLE</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setAlertas(!alertas)} accessibilityRole="checkbox" accessibilityState={{ checked: alertas }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}>
              <Text style={{ color: alertas ? C.blueLight : C.muted, fontSize: 16 }}>{alertas ? '☑' : '☐'}</Text>
              <Text style={{ color: C.white, fontSize: 12 }}>Receber alertas de drop exclusivo</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setIdoso((valor) => !valor)} accessibilityRole="checkbox" accessibilityState={{ checked: idoso }} accessibilityLabel="Sou idoso" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}>
              <Text style={{ color: idoso ? C.blueLight : C.muted, fontSize: 16 }}>{idoso ? '☑' : '☐'}</Text>
              <Text style={{ color: C.white, fontSize: 12 }}>Sou idoso</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setDeficienteFisico((valor) => !valor)} accessibilityRole="checkbox" accessibilityState={{ checked: deficienteFisico }} accessibilityLabel="Sou deficiente físico" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}>
              <Text style={{ color: deficienteFisico ? C.blueLight : C.muted, fontSize: 16 }}>{deficienteFisico ? '☑' : '☐'}</Text>
              <Text style={{ color: C.white, fontSize: 12 }}>Sou deficiente físico</Text>
            </TouchableOpacity>
            <Text style={[s.mutedText, { marginTop: 4, fontSize: 11 }]}>Os dois campos acima são opcionais e ajudam a adaptar sua experiência. A data de nascimento é usada apenas para verificar a maioridade; menores de 18 anos precisam da autorização do responsável antes de comprar. Cadastre-se e ganhe cupom de desconto de até 40%.</Text>
          </View>
        ) : (
          <View testID="hs-auth-linha-opcoes" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 2, marginBottom: 18 }}>
            <TouchableOpacity
              nativeID="hs-auth-lembrar"
              testID="hs-auth-checkbox"
              onPress={() => setLembrar((valor) => !valor)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: lembrar }}
              accessibilityLabel="Lembrar de mim"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}
            >
              <View
                nativeID="hs-auth-caixa-lembrar"
                style={{
                  width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: '#3B82F6',
                  alignItems: 'center', justifyContent: 'center', backgroundColor: lembrar ? '#2563EB' : 'transparent',
                }}
              >
                {lembrar ? <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800', lineHeight: 16 }}>✓</Text> : null}
              </View>
              <Text style={{ color: '#CBD5E1', fontSize: 12 }}>Lembrar de mim</Text>
            </TouchableOpacity>
            {isLogin ? (
              <TouchableOpacity
                nativeID="hs-auth-esqueceu"
                onPress={() => navigate('/esqueceu-senha')}
                accessibilityRole="link"
                accessibilityLabel="Esqueceu a senha?"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={{ color: '#60A5FA', fontSize: 12 }}>Esqueceu a senha?</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        <TouchableOpacity
          nativeID={busy ? 'hs-auth-botao-carregando' : 'hs-auth-botao'}
          onPress={() => void submit()}
          disabled={desabilitado}
          accessibilityRole="button"
          accessibilityLabel={busy ? 'Aguarde...' : rotulo}
          accessibilityState={{ disabled: desabilitado, busy }}
          style={{ minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10, marginTop: 4 }}
        >
          {busy ? <ActivityIndicator color="#FFFFFF" size="small" /> : null}
          <Text nativeID="hs-auth-botao-texto" style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900', letterSpacing: 1.6, textTransform: 'uppercase' }}>
            {busy ? 'Aguarde...' : rotulo}
          </Text>
        </TouchableOpacity>

        <View style={{ marginTop: 20, alignItems: 'center' }}>
          {isAdmin ? (
            <TouchableOpacity onPress={() => navigate('/')} accessibilityRole="link" hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={{ color: '#60A5FA', fontSize: 13 }}>Voltar para a loja</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => {
                const alternativo = isLogin ? '/cadastro' : '/login';
                navigate(redirect !== '/' ? `${alternativo}?redirect=${encodeURIComponent(redirect)}` : alternativo);
              }}
              accessibilityRole="link"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={{ color: '#60A5FA', fontSize: 13 }}>
                {isLogin ? 'Ainda não tem conta? Cadastre-se' : 'Já possui acesso? faça login'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}
