import { StyleSheet } from 'react-native';
import { C } from '../theme';

/** Cores locais do checkout: o azul acompanha a variável de acessibilidade do tema. */
const AZUL = 'var(--hs-accent, #2563EB)';
const AZUL_CLARO = 'var(--hs-accent-light, #3B82F6)';

export const ck = StyleSheet.create({
  pagina: { backgroundColor: '#050505', minHeight: '100%' as unknown as number },
  cabecalho: { marginBottom: 26 },
  titulo: { color: '#FFFFFF', fontSize: 42, fontWeight: '900', letterSpacing: -1.5, textTransform: 'uppercase' },
  subtitulo: { color: C.muted, fontSize: 14, lineHeight: 22, marginTop: 8, maxWidth: 720 },

  card: {
    backgroundColor: 'var(--hs-surface, #080D18)',
    borderWidth: 1,
    borderColor: AZUL,
    borderRadius: 20,
    padding: 26,
    width: '100%',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 4,
  },
  cardTopo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 22 },
  cardNumero: {
    width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: AZUL,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(37,99,235,0.14)',
  },
  cardNumeroTexto: { color: AZUL_CLARO, fontSize: 14, fontWeight: '900' },
  cardTitulo: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', letterSpacing: 0.4 },
  cardDica: { color: C.muted, fontSize: 12, marginTop: 3 },

  linhaCampos: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  campoMeio: { flex: 1, minWidth: 220 },
  campoInteiro: { width: '100%' },
  rotulo: { color: C.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 8 },
  input: {
    backgroundColor: '#050505', borderWidth: 1, borderColor: 'var(--hs-line, #263044)',
    borderRadius: 12, color: '#FFFFFF', paddingVertical: 13, paddingHorizontal: 14,
    fontSize: 15, width: '100%',
  },
  inputFocado: { borderColor: AZUL, shadowColor: '#2563EB', shadowOpacity: 0.2, shadowRadius: 8 },
  inputErro: { borderColor: C.danger },
  erro: { color: '#FCA5A5', fontSize: 12, marginTop: 6 },
  aviso: { color: '#93C5FD', fontSize: 12, marginTop: 8 },

  botao: {
    backgroundColor: AZUL, borderRadius: 12, paddingVertical: 15, paddingHorizontal: 24,
    alignItems: 'center', justifyContent: 'center', width: '100%',
  },
  botaoTexto: { color: '#FFFFFF', fontSize: 13, fontWeight: '900', letterSpacing: 1.2, textTransform: 'uppercase' },
  botaoOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: AZUL },
  botaoOutlineTexto: { color: AZUL_CLARO },
  botaoDesativado: { opacity: 0.5 },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
  acaoMetade: { flex: 1, minWidth: 160 },

  progresso: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  passo: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 16,
    borderRadius: 30, borderWidth: 1, borderColor: 'var(--hs-line, #263044)', backgroundColor: '#080D18',
  },
  passoAtivo: { borderColor: AZUL, backgroundColor: 'rgba(37,99,235,0.16)', shadowColor: '#2563EB', shadowOpacity: 0.28, shadowRadius: 10 },
  passoConcluido: { borderColor: C.success },
  passoNumero: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  passoTexto: { color: C.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  passoTextoAtivo: { color: '#FFFFFF' },
  seta: { color: C.muted, fontSize: 12, alignSelf: 'center' },

  cupomCard: {
    borderWidth: 1, borderColor: 'var(--hs-line, #263044)', borderRadius: 14,
    padding: 14, marginTop: 10, backgroundColor: '#050505',
  },
  cupomCardAtivo: { borderColor: AZUL, backgroundColor: 'rgba(37,99,235,0.12)' },
  cupomTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  cupomCodigo: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', letterSpacing: 1.5 },
  cupomPercentual: { color: AZUL_CLARO, fontSize: 22, fontWeight: '900' },
  cupomEconomia: { color: '#86EFAC', fontSize: 12, marginTop: 4 },
  cupomBotoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  minibotao: { borderWidth: 1, borderColor: AZUL, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12 },
  minibotaoTexto: { color: AZUL_CLARO, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' },
  detalhes: { color: C.muted, fontSize: 12, lineHeight: 19, marginTop: 10 },
  detalheLinha: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 3 },
  detalheRotulo: { color: C.muted, fontSize: 11 },
  detalheValor: { color: '#FFFFFF', fontSize: 11, flexShrink: 1, textAlign: 'right' as const },

  pagamentoOpcao: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderWidth: 1, borderColor: 'var(--hs-line, #263044)', borderRadius: 14,
    padding: 16, marginBottom: 12, backgroundColor: '#050505',
  },
  pagamentoAtivo: { borderColor: AZUL, backgroundColor: 'rgba(37,99,235,0.14)', shadowColor: '#2563EB', shadowOpacity: 0.2, shadowRadius: 12 },
  pagamentoIcone: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, borderColor: AZUL, alignItems: 'center', justifyContent: 'center' },
  pagamentoIconeTexto: { color: AZUL_CLARO, fontSize: 20, fontWeight: '900' },
  pagamentoRadio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: C.muted, alignItems: 'center', justifyContent: 'center' },
  pagamentoRadioAtivo: { borderColor: AZUL_CLARO, backgroundColor: AZUL_CLARO },
  pagamentoRadioPonto: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },

  resumo: {
    backgroundColor: 'var(--hs-surface, #080D18)', borderWidth: 1, borderColor: AZUL,
    borderRadius: 20, padding: 24, width: '100%', maxWidth: 360,
    shadowColor: '#2563EB', shadowOpacity: 0.22, shadowRadius: 18, elevation: 4,
  },
  resumoItem: { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 12 },
  resumoImagem: { width: 48, height: 48, borderRadius: 10, backgroundColor: '#050505' },
  resumoItemNome: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  resumoItemQtd: { color: C.muted, fontSize: 11, marginTop: 3 },
  resumoLinha: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  resumoRotulo: { color: C.muted, fontSize: 13 },
  resumoValor: { color: '#FFFFFF', fontSize: 13 },
  resumoDesconto: { color: '#86EFAC', fontSize: 13, fontWeight: '700' },
  resumoTotal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 18 },
  resumoTotalTexto: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  resumoTotalValor: { color: AZUL_CLARO, fontSize: 26, fontWeight: '900' },
  separador: { height: 1, backgroundColor: 'var(--hs-line, #263044)', marginVertical: 18 },

  confirmacao: { alignItems: 'center', width: '100%' },
  selo: { width: 76, height: 76, borderRadius: 38, borderWidth: 2, borderColor: AZUL, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(37,99,235,0.16)', shadowColor: '#2563EB', shadowOpacity: 0.4, shadowRadius: 22 },
  seloTexto: { color: AZUL_CLARO, fontSize: 38, fontWeight: '900' },
  confirmacaoTitulo: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', textAlign: 'center' as const, marginTop: 20 },
  confirmacaoTexto: { color: C.muted, fontSize: 14, lineHeight: 22, textAlign: 'center' as const, marginTop: 10, maxWidth: 560 },
  numeroPedido: { color: AZUL_CLARO, fontSize: 18, fontWeight: '900', marginTop: 18, letterSpacing: 1 },
  pendente: { color: '#FBBF24', fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginTop: 8 },

  // Prévia visual do cartão e do Pix: mesmo azul/bordas iluminadas do checkout.
  secaoCartao: { borderTopWidth: 1, borderTopColor: 'var(--hs-line, #263044)', marginTop: 22, paddingTop: 20 },
  secaoCabecalho: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  secaoTitulo: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  secaoDica: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 3 },

  cartaoPreview: {
    backgroundColor: 'rgba(37,99,235,0.14)', borderWidth: 1, borderColor: AZUL,
    borderRadius: 16, padding: 16, marginBottom: 18,
    shadowColor: '#2563EB', shadowOpacity: 0.28, shadowRadius: 16, elevation: 3,
  },
  cartaoPreviewTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cartaoPreviewBandeira: { color: AZUL_CLARO, fontSize: 11, fontWeight: '900', letterSpacing: 1.6 },
  cartaoPreviewNumero: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', letterSpacing: 2.4, marginTop: 24 },
  cartaoPreviewRodape: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 14 },
  cartaoPreviewNome: { color: '#DBEAFE', fontSize: 10, fontWeight: '800', letterSpacing: 1.2, flexShrink: 1 },
  cartaoPreviewValidade: { color: '#DBEAFE', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },

  campoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 18 },
  campoMetade: { flex: 1, minWidth: 150 },

  parcelas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 14 },
  parcelaOpcao: {
    borderWidth: 1, borderColor: 'var(--hs-line, #263044)', borderRadius: 10,
    paddingVertical: 9, paddingHorizontal: 13, backgroundColor: '#050505',
  },
  parcelaAtiva: {
    borderColor: AZUL, backgroundColor: 'rgba(37,99,235,0.16)',
    shadowColor: '#2563EB', shadowOpacity: 0.22, shadowRadius: 8,
  },
  parcelaTexto: { color: C.muted, fontSize: 12, fontWeight: '700' },
  parcelaTextoAtivo: { color: '#FFFFFF' },

  avisoSeguro: {
    color: '#93C5FD', fontSize: 12, lineHeight: 19,
    backgroundColor: 'rgba(37,99,235,0.08)', borderLeftWidth: 3, borderLeftColor: AZUL,
    borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12, marginTop: 6,
  },

  pixCaixa: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 18,
    borderWidth: 1, borderColor: 'var(--hs-line, #263044)', borderRadius: 14,
    backgroundColor: '#050505', padding: 16,
  },
  pixTextos: { flex: 1, minWidth: 220 },
  pixTitulo: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  pixTexto: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 6 },
  pixPasso: { color: '#93C5FD', fontSize: 12, lineHeight: 19, marginTop: 8 },
});
