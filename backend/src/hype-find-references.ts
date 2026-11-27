export type TipoHypeFind = 'roupas' | 'tenis' | 'geral';
export type EstiloHypeFind = 'streetwear' | 'esportivo' | 'casual' | 'minimalista' | 'classico';

export interface ReferenciaIlustrativa {
  id: string;
  kind: 'ILUSTRATIVO';
  title: string;
  tipo: TipoHypeFind;
  cor: string;
  estilo: EstiloHypeFind;
  detalhes: string[];
  descricao: string;
  imageUrl: string;
  disclaimer: string;
}

export interface ProdutoIlustrativoColecao {
  id: string;
  kind: 'ILUSTRATIVO';
  title: string;
  tipo: TipoHypeFind;
  cor: string;
  estilo: EstiloHypeFind;
  descricao: string;
  imageUrl: string;
}

export interface ColecaoIlustrativa {
  id: string;
  kind: 'ILUSTRATIVO';
  brand: string;
  conceito: string;
  descricao: string;
  estilo: EstiloHypeFind;
  imageUrl: string;
  produtos: ProdutoIlustrativoColecao[];
  disclaimer: string;
}

export interface AnaliseHypeFind {
  tipo: { valor: string; confianca: 'alta' | 'media' | 'baixa'; origem: 'usuario' | 'heuristica' | 'nao_identificado' };
  cor: { valor: string | null; confianca: 'alta' | 'media' | 'baixa'; origem: 'usuario' | 'heuristica_foto' | 'nao_identificada' };
  estilo: { valor: string; confianca: 'alta' | 'media' | 'baixa'; origem: 'heuristica_texto' | 'heuristica_padrao' | 'nao_identificado' };
  detalhes: string[];
  observacao: string;
}

const DISCLAIMER = 'Referência visual ilustrativa. Não representa produto à venda, preço, estoque, loja ou link de compra.';
const DISCLAIMER_COLECAO = 'Coleção/marca ilustrativa para demonstração da visão HYPE FIND. Não é marca real, não possui loja, preço, estoque ou link de compra.';

const REFS: ReferenciaIlustrativa[] = [
  { id: 'ref-street-preto', kind: 'ILUSTRATIVO', title: 'Streetwear urbano em preto', tipo: 'roupas', cor: 'Preto', estilo: 'streetwear', detalhes: ['silhueta ampla', 'camadas urbanas', 'visual monocromático'], descricao: 'Inspiração streetwear com volume, contraste discreto e atitude urbana.', imageUrl: '/hype-find/refs/streetwear-preto.svg', disclaimer: DISCLAIMER },
  { id: 'ref-street-branco', kind: 'ILUSTRATIVO', title: 'Streetwear claro e limpo', tipo: 'roupas', cor: 'Branco', estilo: 'streetwear', detalhes: ['tons claros', 'sobreposição leve', 'estética urbana'], descricao: 'Referência urbana com base clara e composição moderna.', imageUrl: '/hype-find/refs/streetwear-branco.svg', disclaimer: DISCLAIMER },
  { id: 'ref-esportivo-azul', kind: 'ILUSTRATIVO', title: 'Esportivo dinâmico em azul', tipo: 'roupas', cor: 'Azul', estilo: 'esportivo', detalhes: ['linhas ativas', 'visual técnico', 'conforto em movimento'], descricao: 'Inspiração esportiva com recortes dinâmicos e cor vibrante.', imageUrl: '/hype-find/refs/esportivo-azul.svg', disclaimer: DISCLAIMER },
  { id: 'ref-casual-bege', kind: 'ILUSTRATIVO', title: 'Casual neutro em bege', tipo: 'roupas', cor: 'Bege', estilo: 'casual', detalhes: ['tons neutros', 'caimento confortável', 'uso diário'], descricao: 'Referência casual para uso cotidiano com paleta suave.', imageUrl: '/hype-find/refs/casual-bege.svg', disclaimer: DISCLAIMER },
  { id: 'ref-minimalista-cinza', kind: 'ILUSTRATIVO', title: 'Minimalista essencial em cinza', tipo: 'roupas', cor: 'Cinza', estilo: 'minimalista', detalhes: ['formas limpas', 'poucos elementos', 'paleta neutra'], descricao: 'Inspiração minimalista com foco em forma, proporção e simplicidade.', imageUrl: '/hype-find/refs/minimalista-cinza.svg', disclaimer: DISCLAIMER },
  { id: 'ref-classico-marrom', kind: 'ILUSTRATIVO', title: 'Clássico elegante em marrom', tipo: 'roupas', cor: 'Marrom', estilo: 'classico', detalhes: ['visual atemporal', 'tom terroso', 'acabamento refinado'], descricao: 'Referência clássica com paleta terrosa e aparência equilibrada.', imageUrl: '/hype-find/refs/classico-marrom.svg', disclaimer: DISCLAIMER },
  { id: 'ref-tenis-esportivo-preto', kind: 'ILUSTRATIVO', title: 'Tênis esportivo em preto', tipo: 'tenis', cor: 'Preto', estilo: 'esportivo', detalhes: ['solado robusto', 'visual de performance', 'contraste discreto'], descricao: 'Referência ilustrativa de tênis com linguagem esportiva e versátil.', imageUrl: '/hype-find/refs/tenis-esportivo-preto.svg', disclaimer: DISCLAIMER },
  { id: 'ref-tenis-casual-branco', kind: 'ILUSTRATIVO', title: 'Tênis casual em branco', tipo: 'tenis', cor: 'Branco', estilo: 'casual', detalhes: ['visual limpo', 'uso diário', 'silhueta versátil'], descricao: 'Referência ilustrativa de tênis casual de fácil combinação.', imageUrl: '/hype-find/refs/tenis-casual-branco.svg', disclaimer: DISCLAIMER },
  { id: 'ref-tenis-street-vermelho', kind: 'ILUSTRATIVO', title: 'Tênis street em vermelho', tipo: 'tenis', cor: 'Vermelho', estilo: 'streetwear', detalhes: ['cor de destaque', 'presença urbana', 'perfil marcante'], descricao: 'Referência ilustrativa de tênis com destaque de cor e pegada urbana.', imageUrl: '/hype-find/refs/tenis-street-vermelho.svg', disclaimer: DISCLAIMER },
  { id: 'ref-tenis-minimalista-cinza', kind: 'ILUSTRATIVO', title: 'Tênis minimalista em cinza', tipo: 'tenis', cor: 'Cinza', estilo: 'minimalista', detalhes: ['design limpo', 'sem excessos', 'tom neutro'], descricao: 'Referência ilustrativa de tênis minimalista com linhas simples.', imageUrl: '/hype-find/refs/tenis-minimalista-cinza.svg', disclaimer: DISCLAIMER },
];

const COLECOES: ColecaoIlustrativa[] = [
  {
    id: 'col-aurora-urban', kind: 'ILUSTRATIVO', brand: 'AURORA URBAN', conceito: 'Marca ilustrativa fictícia', estilo: 'streetwear',
    descricao: 'Coleção demonstrativa com pegada urbana, volumes modernos e atitude street. Exemplo de como marcas externas apareceriam no HYPE FIND.',
    imageUrl: '/hype-find/refs/streetwear-preto.svg', disclaimer: DISCLAIMER_COLECAO,
    produtos: [
      { id: 'col-aurora-urban-1', kind: 'ILUSTRATIVO', title: 'Jaqueta urbana oversized', tipo: 'roupas', cor: 'Preto', estilo: 'streetwear', descricao: 'Peça ilustrativa com silhueta ampla e visual urbano.', imageUrl: '/hype-find/refs/streetwear-preto.svg' },
      { id: 'col-aurora-urban-2', kind: 'ILUSTRATIVO', title: 'Camiseta street em camadas', tipo: 'roupas', cor: 'Branco', estilo: 'streetwear', descricao: 'Peça ilustrativa com base clara e estética de sobreposição.', imageUrl: '/hype-find/refs/streetwear-branco.svg' },
      { id: 'col-aurora-urban-3', kind: 'ILUSTRATIVO', title: 'Tênis street destaque vermelho', tipo: 'tenis', cor: 'Vermelho', estilo: 'streetwear', descricao: 'Calçado ilustrativo com presença urbana e cor de destaque.', imageUrl: '/hype-find/refs/tenis-street-vermelho.svg' },
    ],
  },
  {
    id: 'col-norte-lab', kind: 'ILUSTRATIVO', brand: 'NORTE LAB', conceito: 'Marca ilustrativa fictícia', estilo: 'esportivo',
    descricao: 'Coleção demonstrativa com foco em performance, linhas técnicas e energia esportiva. Exemplo ilustrativo de descoberta de marca.',
    imageUrl: '/hype-find/refs/esportivo-azul.svg', disclaimer: DISCLAIMER_COLECAO,
    produtos: [
      { id: 'col-norte-lab-1', kind: 'ILUSTRATIVO', title: 'Top técnico dinâmico', tipo: 'roupas', cor: 'Azul', estilo: 'esportivo', descricao: 'Peça ilustrativa com linguagem esportiva e recortes ativos.', imageUrl: '/hype-find/refs/esportivo-azul.svg' },
      { id: 'col-norte-lab-2', kind: 'ILUSTRATIVO', title: 'Tênis performance preto', tipo: 'tenis', cor: 'Preto', estilo: 'esportivo', descricao: 'Calçado ilustrativo com solado robusto e visual de performance.', imageUrl: '/hype-find/refs/tenis-esportivo-preto.svg' },
      { id: 'col-norte-lab-3', kind: 'ILUSTRATIVO', title: 'Conjunto essential cinza', tipo: 'roupas', cor: 'Cinza', estilo: 'minimalista', descricao: 'Peça ilustrativa clean para treinos e rotina.', imageUrl: '/hype-find/refs/minimalista-cinza.svg' },
    ],
  },
  {
    id: 'col-brisa-essential', kind: 'ILUSTRATIVO', brand: 'BRISA ESSENTIALS', conceito: 'Marca ilustrativa fictícia', estilo: 'casual',
    descricao: 'Coleção demonstrativa de essenciais cotidianos, neutros e versáteis. Exemplo ilustrativo de catálogo de marca externa.',
    imageUrl: '/hype-find/refs/casual-bege.svg', disclaimer: DISCLAIMER_COLECAO,
    produtos: [
      { id: 'col-brisa-essential-1', kind: 'ILUSTRATIVO', title: 'Camisa casual neutra', tipo: 'roupas', cor: 'Bege', estilo: 'casual', descricao: 'Peça ilustrativa de uso diário com paleta suave.', imageUrl: '/hype-find/refs/casual-bege.svg' },
      { id: 'col-brisa-essential-2', kind: 'ILUSTRATIVO', title: 'Tênis casual branco', tipo: 'tenis', cor: 'Branco', estilo: 'casual', descricao: 'Calçado ilustrativo versátil para combinações do dia a dia.', imageUrl: '/hype-find/refs/tenis-casual-branco.svg' },
      { id: 'col-brisa-essential-3', kind: 'ILUSTRATIVO', title: 'Peça clássica terrosa', tipo: 'roupas', cor: 'Marrom', estilo: 'classico', descricao: 'Peça ilustrativa com acabamento atemporal e tom terroso.', imageUrl: '/hype-find/refs/classico-marrom.svg' },
    ],
  },
];

const ESTILO_KEYWORDS: Array<{ estilo: EstiloHypeFind; palavras: string[] }> = [
  { estilo: 'streetwear', palavras: ['street', 'urbano', 'oversized', 'larga', 'cargo', 'moletom', 'hoodie', 'hype'] },
  { estilo: 'esportivo', palavras: ['esportivo', 'sport', 'treino', 'corrida', 'running', 'academia', 'performance', 'dry'] },
  { estilo: 'minimalista', palavras: ['minimalista', 'clean', 'basico', 'básico', 'simples', 'essencial', 'neutro'] },
  { estilo: 'classico', palavras: ['classico', 'clássico', 'elegante', 'social', 'alfaiataria', 'atemporal'] },
  { estilo: 'casual', palavras: ['casual', 'dia a dia', 'confortavel', 'confortável', 'jeans', 'camiseta'] },
];

function normalizarTexto(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function inferirEstilo(termo?: string | null, grupo?: string | null): { valor: EstiloHypeFind; confianca: 'alta' | 'media' | 'baixa'; origem: AnaliseHypeFind['estilo']['origem'] } {
  const texto = normalizarTexto(termo ?? '');
  for (const regra of ESTILO_KEYWORDS) {
    if (regra.palavras.some((p) => texto.includes(normalizarTexto(p)))) {
      return { valor: regra.estilo, confianca: texto.split(/\s+/).filter(Boolean).length <= 2 ? 'media' : 'alta', origem: 'heuristica_texto' };
    }
  }
  if (grupo === 'tenis') return { valor: 'esportivo', confianca: 'baixa', origem: 'heuristica_padrao' };
  if (grupo === 'roupas') return { valor: 'casual', confianca: 'baixa', origem: 'heuristica_padrao' };
  return { valor: 'casual', confianca: 'baixa', origem: 'nao_identificado' };
}

export function analisarBusca(input: { termo?: string | null; cor?: string | null; grupo?: string | null; temFoto: boolean }): AnaliseHypeFind {
  const estilo = inferirEstilo(input.termo, input.grupo);
  const tipoValor = input.grupo === 'roupas' ? 'Roupas' : input.grupo === 'tenis' ? 'Tênis' : (input.termo ? 'Inferido pelo termo' : 'Não identificado');
  const tipoOrigem = input.grupo ? 'usuario' : (input.termo ? 'heuristica' : 'nao_identificado');
  const tipoConfianca = input.grupo ? 'alta' : (input.termo ? 'media' : 'baixa');
  const corOrigem = input.cor ? 'usuario' : (input.temFoto ? 'nao_identificada' : 'nao_identificada');
  const corConfianca = input.cor ? 'alta' : 'baixa';
  const detalhes: string[] = [];
  if (input.grupo) detalhes.push(`Tipo informado: ${input.grupo === 'roupas' ? 'roupas' : 'tênis'}`);
  if (input.cor) detalhes.push(`Cor considerada: ${input.cor}`);
  if (input.temFoto) detalhes.push('Imagem enviada: cor pode ser estimada localmente no navegador');
  if (input.termo) detalhes.push(`Termo analisado: "${input.termo}"`);
  if (estilo.origem !== 'nao_identificado') detalhes.push(`Estilo inferido por heurística: ${estilo.valor}`);

  return {
    tipo: { valor: tipoValor, confianca: tipoConfianca, origem: tipoOrigem },
    cor: { valor: input.cor ?? null, confianca: corConfianca, origem: corOrigem },
    estilo: { valor: estilo.valor, confianca: estilo.confianca, origem: estilo.origem },
    detalhes,
    observacao: 'Análise heurística explicável. Não utiliza reconhecimento visual avançado por IA; use como apoio à descoberta.',
  };
}

export function selecionarReferenciasIlustrativas(input: { termo?: string | null; cor?: string | null; grupo?: string | null }): ReferenciaIlustrativa[] {
  const estilo = inferirEstilo(input.termo, input.grupo).valor;
  const grupo = input.grupo ?? null;
  const cor = input.cor ?? null;
  const pontuadas = REFS.map((ref) => {
    let score = 0;
    if (grupo && ref.tipo === grupo) score += 4;
    if (!grupo) score += 1;
    if (cor && ref.cor === cor) score += 3;
    if (ref.estilo === estilo) score += 3;
    if (input.termo) {
      const t = normalizarTexto(input.termo);
      if (normalizarTexto(ref.title).includes(t) || ref.detalhes.some((d) => normalizarTexto(d).includes(t))) score += 1;
    }
    return { ref, score };
  });
  return pontuadas
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.ref.title.localeCompare(b.ref.title))
    .slice(0, 6)
    .map((p) => p.ref);
}

export function selecionarColecoesIlustrativas(input: { termo?: string | null; cor?: string | null; grupo?: string | null }): ColecaoIlustrativa[] {
  const estilo = inferirEstilo(input.termo, input.grupo).valor;
  const grupo = input.grupo ?? null;
  const cor = input.cor ?? null;
  const termoNorm = normalizarTexto(input.termo ?? '');
  const pontuadas = COLECOES.map((col) => {
    let score = 0;
    if (col.estilo === estilo) score += 3;
    if (grupo && col.produtos.some((p) => p.tipo === grupo)) score += 2;
    if (cor && col.produtos.some((p) => p.cor === cor)) score += 2;
    if (termoNorm) {
      const hay = normalizarTexto([col.brand, col.descricao, col.conceito, ...col.produtos.map((p) => `${p.title} ${p.cor} ${p.estilo}`)].join(' '));
      if (hay.includes(termoNorm)) score += 2;
    }
    if (!termoNorm && !grupo && !cor) score += 1;
    return { col, score };
  });
  return pontuadas
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.col.brand.localeCompare(b.col.brand))
    .slice(0, 3)
    .map((p) => p.col);
}

export const TODAS_REFERENCIAS_ILUSTRATIVAS = REFS;
export const TODAS_COLECOES_ILUSTRATIVAS = COLECOES;
