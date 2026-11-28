import assert from 'node:assert/strict';
import test from 'node:test';

import { GRUPOS_TEXTO, MAPA_IMAGENS_HOME, SLOTS_IMAGEM_HOME, TEXTOS_PADRAO, destinoValido, mesclarConteudoEditado, validarTextosSite } from '../src/content-defaults.ts';

type Secao = { id: string; label: string; enabled: boolean; content?: Record<string, any> };
type Cfg = { homeSections?: Secao[] };

function cfgBase(): Cfg {
  return {
    homeSections: [
      { id: 'hero', label: 'Hero', enabled: true, content: { eyebrow: 'PADRAO', title: 'Titulo padrao', ctaTo: '/catalogo' } },
      { id: 'banner', label: 'Banner', enabled: true, content: { title: 'DROP', image: '/velho.png', ctaTo: '/novidades' } },
      { id: 'original', label: 'Original', enabled: true, content: { title: 'IDENTIDADE', image: '/lobo-velho.png' } },
      { id: 'hypefind', label: 'HYPE FIND', enabled: true, content: { eyebrow: 'HYPE FIND' } },
      { id: 'destaques', label: 'Destaques', enabled: true, content: { title: 'Destaques' } },
    ],
  };
}

function asset(slot: string, imageUrl: string, visible = true) {
  return { slot, imageUrl, posX: 50, posY: 50, widthPct: 40, positioned: true, visible };
}

test('texto editado no Admin prevalece sobre o valor da configuração da Home', () => {
  const mesclado = mesclarConteudoEditado(cfgBase(), { 'home.heroEyebrow': 'EDITADO' }, []);
  assert.equal(mesclado.homeSections?.[0].content?.eyebrow, 'EDITADO');
});

test('mesclagem não altera o objeto de configuração original', () => {
  const cfg = cfgBase();
  mesclarConteudoEditado(cfg, { 'home.heroEyebrow': 'EDITADO' }, [asset('home-banner-imagem', '/novo.png')]);
  assert.equal(cfg.homeSections?.[0].content?.eyebrow, 'PADRAO');
  assert.equal(cfg.homeSections?.[1].content?.image, '/velho.png');
});

test('sem edição, o valor da configuração permanece', () => {
  const mesclado = mesclarConteudoEditado(cfgBase(), {}, []);
  assert.equal(mesclado.homeSections?.[0].content?.eyebrow, 'PADRAO');
});

test('novos textos editáveis aparecem na seção correta', () => {
  const mesclado = mesclarConteudoEditado(cfgBase(), {
    'home.heroCtaLabel': 'Comprar agora',
    'home.bannerHighlight': 'NOVO DROP',
    'home.originalSignature': 'ASSINATURA EDITADA',
    'home.destaquesEmptyTitle': 'Sem novidades',
  }, []);
  assert.equal(mesclado.homeSections?.[0].content?.ctaLabel, 'Comprar agora');
  assert.equal(mesclado.homeSections?.[1].content?.highlight, 'NOVO DROP');
  assert.equal(mesclado.homeSections?.[2].content?.signature, 'ASSINATURA EDITADA');
  assert.equal(mesclado.homeSections?.[4].content?.emptyTitle, 'Sem novidades');
});

test('imagem enviada para um slot da Home substitui a imagem da configuração', () => {
  const mesclado = mesclarConteudoEditado(cfgBase(), {}, [
    asset('home-hero-fundo', '/hero.png'),
    asset('home-banner-imagem', '/drop.png'),
    asset('home-original-imagem', '/original.png'),
  ]);
  assert.equal(mesclado.homeSections?.[0].content?.bgImage, '/hero.png');
  assert.equal(mesclado.homeSections?.[1].content?.image, '/drop.png');
  assert.equal(mesclado.homeSections?.[2].content?.image, '/original.png');
});

test('slot invisível não substitui a imagem da configuração', () => {
  const mesclado = mesclarConteudoEditado(cfgBase(), {}, [asset('home-banner-imagem', '/oculta.png', false)]);
  assert.equal(mesclado.homeSections?.[1].content?.image, '/velho.png');
});

test('destino editado inseguro volta para o padrão da Home', () => {
  const mesclado = mesclarConteudoEditado(cfgBase(), {
    'home.bannerCtaTo': 'javascript:alert(1)',
    'home.heroCtaTo': '//externo.example',
  }, []);
  assert.equal(mesclado.homeSections?.[1].content?.ctaTo, '/novidades');
  assert.equal(mesclado.homeSections?.[0].content?.ctaTo, '/catalogo');
});

test('destino interno válido é preservado', () => {
  const mesclado = mesclarConteudoEditado(cfgBase(), { 'home.bannerCtaTo': '/catalogo?cor=azul#topo' }, []);
  assert.equal(mesclado.homeSections?.[1].content?.ctaTo, '/catalogo?cor=azul#topo');
});

test('destino válido aceita apenas rota interna sem espaço', () => {
  assert.equal(destinoValido('/catalogo'), true);
  assert.equal(destinoValido('/catalogo?cor=azul#topo'), true);
  assert.equal(destinoValido('//externo.example'), false);
  assert.equal(destinoValido('/\\externo.example'), false);
  assert.equal(destinoValido('javascript:alert(1)'), false);
  assert.equal(destinoValido('/com espaço'), false);
  assert.equal(destinoValido(''), false);
});

test('validação bloqueia chave inválida, texto longo e destino inseguro antes de salvar', () => {
  assert.equal(validarTextosSite({ 'home.heroCtaTo': '/catalogo' }), null);
  assert.match(validarTextosSite({ 'chave$inválida': 'x' }) ?? '', /Chave inválida/);
  assert.match(validarTextosSite({ 'home.heroText': 'x'.repeat(4001) }) ?? '', /muito longo/);
  assert.match(validarTextosSite({ 'home.bannerCtaTo': 'https://externo.example' }) ?? '', /Destino inválido/);
});

test('todo slot de imagem da Home é aplicado pela mesclagem', () => {
  const mapeados = new Set(Object.values(MAPA_IMAGENS_HOME).flatMap((campos) => Object.values(campos)));
  SLOTS_IMAGEM_HOME.forEach(({ slot }) => assert.ok(mapeados.has(slot), `slot ${slot} sem mapeamento`));
});

test('todo texto padrão aparece em um grupo editável do painel', () => {
  const editaveis = new Set(GRUPOS_TEXTO.flatMap((grupo) => grupo.itens.map((item) => item.chave)));
  Object.keys(TEXTOS_PADRAO).forEach((chave) => assert.ok(editaveis.has(chave as keyof typeof TEXTOS_PADRAO), `chave ${chave} sem campo no painel`));
});
