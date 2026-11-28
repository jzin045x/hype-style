import { useEffect, useMemo } from 'react';
import { Animated, Image, Text, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { useAcessibilidade } from '../accessibility';
import { Button } from '../components';
import { useContent } from '../content';
import { s } from '../theme';

type Pessoa = {
  nome: string;
  funcao: string;
  descricao: string;
  // Coloque aqui o caminho da foto quando ela chegar, ex: '/equipe/vinicius.jpg'
  foto?: string;
};

// Os textos editáveis ficam em content-defaults.ts; aqui ficam nomes, chips e fotos.
const FRASE_PROFESSORES = 'Obrigado por nos ajudar a trilhar nossos caminhos como profissionais.';
const DIFERENCIAL_CHIPS = [
  'Texto em 2 níveis', 'Fonte para dislexia', 'Espaçamento amplo',
  'Leitura em voz alta', 'Ler página e imagens', 'Alto contraste',
  'Contraste reforçado', 'Destacar links', 'Cursor ampliado',
  'Botões maiores', 'Foco visível', 'Sem animações', 'Teclado e atalhos',
];

const DESCONTO_CHIPS = [
  'DOADOR35 · 35% OFF', 'Carteirinha + comprovante', 'Não cumulativo',
  'CARIDADE10 · 25% OFF', 'Doadores de sangue e órgãos', 'Apoio à caridade',
];

const PROFESSORES: Pessoa[] = [
  { nome: 'Vinícius', funcao: 'Professor', descricao: 'Professor do curso', foto: '/equipe/vinicius.png' },
  { nome: 'Bartus', funcao: 'Professor', descricao: 'Professor do curso', foto: '/equipe/bartus.png' },
  { nome: 'Luciana', funcao: 'Professora', descricao: 'Professora do curso', foto: '/equipe/luciana.png' },
];

const EQUIPE: Pessoa[] = [
  { nome: 'Brian Felipe', funcao: 'Equipe do projeto', descricao: '', foto: '/equipe/brian-felipe.png' },
  { nome: 'Kayki Adriano', funcao: 'Equipe do projeto', descricao: '', foto: '/equipe/kaiky-adriano.png' },
  { nome: 'João Agiala', funcao: 'Equipe do projeto', descricao: '', foto: '/equipe/joao-agiala.png' },
];

const NAVY = '#0B1220';
const CARD = '#111B2E';
const LINE = '#1E3A6B';
const BLUE = '#3B82F6';
const BLUE_LIGHT = '#60A5FA';
const WHITE = '#F8FAFC';
const MUTED = '#94A3B8';

const page = {
  backgroundColor: NAVY,
  minHeight: '100%' as unknown as number,
  paddingBottom: 72,
  overflow: 'hidden' as const,
};

const glow = {
  position: 'absolute' as const,
  borderRadius: 300,
  backgroundColor: 'rgba(37,99,235,0.10)',
};

const eyebrow = { color: BLUE_LIGHT, fontSize: 12, fontWeight: '800' as const, letterSpacing: 4, textTransform: 'uppercase' as const, marginBottom: 12 };
const pageTitle = { color: WHITE, fontSize: 48, fontWeight: '900' as const, letterSpacing: -1.5, textTransform: 'uppercase' as const, lineHeight: 54 };
const intro = { color: MUTED, fontSize: 16, lineHeight: 25, maxWidth: 680, marginTop: 14 };
const sectionTitle = { color: WHITE, fontSize: 32, fontWeight: '900' as const, letterSpacing: -1, textTransform: 'uppercase' as const };
const grid = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, justifyContent: 'center' as const, gap: 18 };
const card = {
  backgroundColor: CARD,
  borderWidth: 1,
  borderColor: LINE,
  borderRadius: 20,
  padding: 0,
  flexBasis: 280,
  flexGrow: 1,
  maxWidth: 360,
  overflow: 'hidden' as const,
  shadowColor: BLUE,
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.16,
  shadowRadius: 22,
};
const fotoArea = {
  width: '100%',
  aspectRatio: 1,
  borderRadius: 12,
  overflow: 'hidden' as const,
  backgroundColor: 'rgba(37,99,235,0.14)',
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};
const fotoImg = {
  position: 'absolute' as const,
  top: 0, left: 0, right: 0, bottom: 0,
  width: '100%', height: '100%',
  objectFit: 'cover' as const,
} as never;
// Padrão único dos seis cards (o mesmo do Bartus): área quadrada com a foto
// preenchendo até as bordas, sem faixas vazias. O texto fica só na faixa preta
// inferior. Fotos quadradas, como a do Bartus, não sofrem recorte.
const fotoAreaCard = { aspectRatio: 1, backgroundColor: CARD };
const fotoImgCard = { objectFit: 'cover' as const } as never;
const faixaPreta = {
  backgroundColor: '#000000',
  marginTop: 2,
  paddingVertical: 14,
  paddingHorizontal: 16,
  alignItems: 'center' as const,
};
const avatarTexto = { color: WHITE, fontSize: 64, fontWeight: '900' as const, letterSpacing: 2 };
const nomeSobre = { color: WHITE, fontSize: 20, fontWeight: '900' as const, textAlign: 'center' as const };
const tituloSobre = { color: '#22D3EE', fontSize: 9, fontWeight: '800' as const, letterSpacing: 1.5, textTransform: 'uppercase' as const, textAlign: 'center' as const, marginBottom: 5 };
const quoteBox = {
  borderLeftWidth: 3,
  borderLeftColor: BLUE,
  backgroundColor: 'rgba(37,99,235,0.10)',
  borderRadius: 12,
  paddingVertical: 16,
  paddingHorizontal: 20,
  marginTop: 16,
  marginBottom: 24,
};
const quoteText = { color: '#DBEAFE', fontSize: 15, lineHeight: 23, fontStyle: 'italic' as const };
const epigrafeBox = {
  borderLeftWidth: 3,
  borderLeftColor: '#22D3EE',
  backgroundColor: 'rgba(34,211,238,0.06)',
  borderRadius: 12,
  paddingVertical: 14,
  paddingHorizontal: 20,
  marginTop: 26,
  maxWidth: 680,
};
const epigrafeLabel = { color: '#22D3EE', fontSize: 10, fontWeight: '900' as const, letterSpacing: 2, textTransform: 'uppercase' as const, marginBottom: 8 };
const epigrafeTexto = { color: '#DBEAFE', fontSize: 15, lineHeight: 23, fontStyle: 'italic' as const };
const epigrafeRef = { color: BLUE_LIGHT, fontSize: 12, fontWeight: '800' as const, marginTop: 8 };
const diferencialBox = {
  borderWidth: 1,
  borderColor: 'rgba(34,211,238,0.35)',
  backgroundColor: 'rgba(34,211,238,0.06)',
  borderRadius: 20,
  paddingVertical: 26,
  paddingHorizontal: 28,
};
const diferencialCabecalho = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14 };
const diferencialIcone = {
  width: 46, height: 46, borderRadius: 14,
  backgroundColor: 'rgba(34,211,238,0.14)',
  alignItems: 'center' as const, justifyContent: 'center' as const,
};
const diferencialIconeTexto = { color: '#22D3EE', fontSize: 22, fontWeight: '900' as const };
const diferencialTitulo = { color: WHITE, fontSize: 26, fontWeight: '900' as const, letterSpacing: -0.5 };
const diferencialTexto = { color: '#DBEAFE', fontSize: 15, lineHeight: 24, maxWidth: 760, marginTop: 12 };
const diferencialChips = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 10, marginTop: 18 };
const diferencialChip = {
  borderWidth: 1,
  borderColor: 'rgba(96,165,250,0.40)',
  backgroundColor: 'rgba(37,99,235,0.12)',
  borderRadius: 999,
  paddingVertical: 8,
  paddingHorizontal: 14,
};
const diferencialChipTexto = { color: BLUE_LIGHT, fontSize: 12, fontWeight: '800' as const, letterSpacing: 1, textTransform: 'uppercase' as const };
const descontoBox = {
  ...diferencialBox,
  borderColor: 'rgba(52,211,153,0.35)',
  backgroundColor: 'rgba(16,185,129,0.06)',
};
const descontoIcone = {
  ...diferencialIcone,
  backgroundColor: 'rgba(16,185,129,0.14)',
};
const descontoIconeTexto = { color: '#34D399', fontSize: 22, fontWeight: '900' as const };
const descontoChip = {
  ...diferencialChip,
  borderColor: 'rgba(52,211,153,0.40)',
  backgroundColor: 'rgba(5,150,105,0.12)',
};
const descontoChipTexto = { ...diferencialChipTexto, color: '#6EE7B7' };
const hypeFindBox = {
  ...diferencialBox,
  borderColor: 'rgba(167,139,250,0.35)',
  backgroundColor: 'rgba(139,92,246,0.06)',
};
const hypeFindIcone = {
  ...diferencialIcone,
  backgroundColor: 'rgba(139,92,246,0.16)',
};
const hypeFindIconeTexto = { color: '#C4B5FD', fontSize: 22, fontWeight: '900' as const };
const hypeFindChips = ['PESQUISA INTELIGENTE', 'DESCOBERTA DE PRODUTOS', 'INTEGRAÇÃO FUTURA', 'EXPERIÊNCIA PERSONALIZADA'];
const hypeFindChip = {
  ...diferencialChip,
  borderColor: 'rgba(167,139,250,0.40)',
  backgroundColor: 'rgba(139,92,246,0.12)',
};
const hypeFindChipTexto = { ...diferencialChipTexto, color: '#DDD6FE' };

function animar(valor: Animated.Value) {
  return {
    opacity: valor,
    transform: [
      { translateY: valor.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
    ],
  } as never;
}

function iniciais(nomePessoa: string): string {
  return nomePessoa.trim().split(/\s+/).filter(Boolean).slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? '').join('');
}

function PessoaCard({ pessoa, fade }: { pessoa: Pessoa; fade: Animated.Value }) {
  return (
    <Animated.View style={[card, animar(fade)]}>
      <View style={[fotoArea, fotoAreaCard]}>
        {pessoa.foto ? (
          <Image
            source={{ uri: pessoa.foto }}
            style={[fotoImg, fotoImgCard]}
            resizeMode="cover"
            accessibilityLabel={pessoa.nome}
          />
        ) : (
          <Text style={avatarTexto}>{iniciais(pessoa.nome)}</Text>
        )}
      </View>
      <View style={faixaPreta}>
        <Text nativeID="hs-equipe-funcao" style={tituloSobre}>{pessoa.descricao || pessoa.funcao}</Text>
        <Text style={nomeSobre}>{pessoa.nome}</Text>
      </View>
    </Animated.View>
  );
}

function SectionTitle({ titulo, legenda }: { titulo: string; legenda: string }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={eyebrow}>{legenda}</Text>
      <Text style={sectionTitle}>{titulo}</Text>
    </View>
  );
}

export function NossaEquipeScreen() {
  const navigate = useNavigate();
  const { nivelTexto, altoContraste, reduzirAnimacoes, ativarTudo, restaurar } = useAcessibilidade();
  const { text } = useContent();
  const modoAcessivelAtivo = nivelTexto > 0 || altoContraste || reduzirAnimacoes;
  const cabecalho = useMemo(() => new Animated.Value(0), []);
  const cards = useMemo(() => Array.from({ length: PROFESSORES.length + EQUIPE.length }, () => new Animated.Value(0)), []);
  const diferencial = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    const duracao = (normal: number) => reduzirAnimacoes ? 0 : normal;
    const atraso = (normal: number) => reduzirAnimacoes ? 0 : normal;
    const animacoes = [
      Animated.timing(cabecalho, { toValue: 1, duration: duracao(520), useNativeDriver: false }),
      ...cards.map((valor, indice) =>
        Animated.timing(valor, { toValue: 1, duration: duracao(480), delay: atraso(100 + indice * 70), useNativeDriver: false }),
      ),
      Animated.timing(diferencial, {
        toValue: 1,
        duration: duracao(480),
        delay: atraso(100 + (PROFESSORES.length + EQUIPE.length) * 70),
        useNativeDriver: false,
      }),
    ];
    animacoes.forEach((animacao) => animacao.start());
    return () => animacoes.forEach((animacao) => animacao.stop());
  }, [cabecalho, cards, diferencial, reduzirAnimacoes]);

  return (
    <View style={page}>
      <View style={[glow, { width: 460, height: 460, top: -180, right: -120 }]} />
      <View style={[glow, { width: 380, height: 380, bottom: -160, left: -140, backgroundColor: 'rgba(37,99,235,0.07)' }]} />

      <View style={s.container}>
        <Animated.View style={[animar(cabecalho), { paddingTop: 64 }]}>
          <Text style={eyebrow}>HYPE STYLE / TCC</Text>
          <Text style={pageTitle}>Nossa equipe</Text>
          <Text style={intro}>{text('equipe.intro')}</Text>
          <View style={epigrafeBox}>
            <Text nativeID="hs-equipe-epigrafe" style={epigrafeLabel}>Epígrafe</Text>
            <Text style={epigrafeTexto}>{text('equipe.epigrafe')}</Text>
            <Text style={epigrafeRef}>– Mateus 6:33</Text>
          </View>
        </Animated.View>

        <View style={{ marginTop: 46 }}>
          <SectionTitle titulo="Professores" legenda="Homenagem" />
          <View style={quoteBox}>
            <Text style={quoteText}>“{FRASE_PROFESSORES}”</Text>
          </View>
          <View style={grid}>
            {PROFESSORES.map((pessoa, indice) => (
              <PessoaCard key={pessoa.nome} pessoa={pessoa} fade={cards[indice]} />
            ))}
          </View>
        </View>

        <View style={{ marginTop: 54 }}>
          <SectionTitle titulo="Equipe do projeto" legenda="Quem fez acontecer" />
          <View style={grid}>
            {EQUIPE.map((pessoa, indice) => (
              <PessoaCard key={pessoa.nome} pessoa={pessoa} fade={cards[PROFESSORES.length + indice]} />
            ))}
          </View>
        </View>

        <Animated.View style={[animar(diferencial), { marginTop: 54 }]}>
          <SectionTitle titulo="Nosso diferencial" legenda="Para todo mundo" />
          <View style={diferencialBox}>
            <View style={diferencialCabecalho}>
              <View style={diferencialIcone}>
                <Text style={diferencialIconeTexto}>♿</Text>
              </View>
              <Text style={diferencialTitulo}>{text('equipe.diferencialTitulo')}</Text>
            </View>
            <Text style={diferencialTexto}>{text('equipe.diferencialTexto')}</Text>
            <View style={diferencialChips}>
              {DIFERENCIAL_CHIPS.map((chip) => (
                <View key={chip} style={diferencialChip}>
                  <Text style={diferencialChipTexto}>{chip}</Text>
                </View>
              ))}
            </View>
            <View style={{ marginTop: 20 }}>
              <Button
                title={modoAcessivelAtivo ? 'Desativar modo acessível' : 'Ativar modo acessível'}
                onPress={modoAcessivelAtivo ? restaurar : ativarTudo}
                variant={modoAcessivelAtivo ? 'outline' : 'primary'}
              />
            </View>
          </View>
        </Animated.View>

        <View style={{ marginTop: 54 }}>
          <SectionTitle titulo="NOSSA FERRAMENTA" legenda="HYPE FIND — FUTURA INTEGRAÇÃO" />
          <View style={hypeFindBox}>
            <View style={diferencialCabecalho}>
              <View style={hypeFindIcone}>
                <Text style={hypeFindIconeTexto}>✦</Text>
              </View>
              <Text style={diferencialTitulo}>{text('equipe.hypeFindTitulo')}</Text>
            </View>
            <Text style={diferencialTexto}>{text('equipe.hypeFindTexto')}</Text>
            <View style={diferencialChips}>
              {hypeFindChips.map((chip) => (
                <View key={chip} style={hypeFindChip}>
                  <Text style={hypeFindChipTexto}>{chip}</Text>
                </View>
              ))}
            </View>
            <View style={{ marginTop: 20 }}>
              <Button title="CONHECER O HYPE FIND" onPress={() => navigate('/hype-find')} variant="outline" />
            </View>
          </View>
        </View>

        <View style={{ marginTop: 54 }}>
          <SectionTitle titulo="Desconto solidário" legenda="Para quem doa" />
          <View style={descontoBox}>
            <View style={diferencialCabecalho}>
              <View style={descontoIcone}>
                <Text style={descontoIconeTexto}>♥</Text>
              </View>
              <Text style={diferencialTitulo}>{text('equipe.descontoTitulo')}</Text>
            </View>
            <Text style={diferencialTexto}>{text('equipe.descontoTexto')}</Text>
            <View style={diferencialChips}>
              {DESCONTO_CHIPS.map((chip) => (
                <View key={chip} style={descontoChip}>
                  <Text style={descontoChipTexto}>{chip}</Text>
                </View>
              ))}
            </View>
            <View style={{ marginTop: 20 }}>
              <Button title="Usar meu desconto" onPress={() => navigate('/checkout')} variant="outline" />
            </View>
          </View>
        </View>

        <View style={{ alignItems: 'center', marginTop: 44 }}>
          <Button title="Voltar ao início" onPress={() => navigate('/')} />
        </View>
      </View>
    </View>
  );
}
