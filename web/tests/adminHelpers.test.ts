import assert from 'node:assert/strict';
import test from 'node:test';

import { bannerInputDoFormulario, bannerVazio, formularioDeBanner, linkBannerValido, posicaoLogo, textosDaHome } from '../src/adminHelpers.ts';

test('posicaoLogo devolve estilo vazio quando o slot nunca foi posicionado', () => {
  assert.deepEqual(posicaoLogo(undefined), {});
  assert.deepEqual(posicaoLogo({
    slot: 'logo', imageUrl: '/uploads/site/x.png', posX: 30, posY: 70, widthPct: 25,
    positioned: false, visible: true,
  }), {});
});

test('posicaoLogo centraliza a imagem posicionada no cabeçalho', () => {
  const estilo = posicaoLogo({
    slot: 'logo', imageUrl: '/uploads/site/x.png', posX: 30, posY: 70, widthPct: 25,
    positioned: true, visible: true,
  }, 46);
  assert.deepEqual(estilo, {
    position: 'absolute',
    left: 'calc(30% - 12.5%)',
    top: '70%',
    width: '25%',
    height: 46,
    marginTop: -23,
  });
});

test('textosDaHome extrai somente pares campo/chave existentes', () => {
  const textos = textosDaHome({
    homeSections: [
      { id: 'hero', label: 'Hero', enabled: true, content: { eyebrow: 'NOVO', title: 'TITULO', ctaTo: '/catalogo', extra: 'ignorado' } },
      { id: 'banner', label: 'Banner', enabled: true, content: { title: 'DROP' } },
    ],
  });
  assert.equal(textos['home.heroEyebrow'], 'NOVO');
  assert.equal(textos['home.heroTitleTop'], 'TITULO');
  assert.equal(textos['home.heroCtaTo'], '/catalogo');
  assert.equal(textos['home.bannerTitle'], 'DROP');
  assert.equal(Object.keys(textos).length, 4);
});

test('linkBannerValido aceita rotas internas e rejeita protocolos', () => {
  assert.equal(linkBannerValido('/catalogo'), true);
  assert.equal(linkBannerValido('/'), true);
  assert.equal(linkBannerValido('//evil.com'), false);
  assert.equal(linkBannerValido('javascript:alert(1)'), false);
  assert.equal(linkBannerValido(''), true);
});

test('bannerInputDoFormulario normaliza datas vazias, ordem e slot', () => {
  const entrada = bannerInputDoFormulario({
    ...bannerVazio, title: 'DROP', linkTo: '/catalogo', sortOrder: '3', active: true,
  });
  assert.deepEqual(entrada, {
    slot: 'home', title: 'DROP', subtitle: '', imageUrl: '', linkTo: '/catalogo',
    active: true, startsAt: null, endsAt: null, sortOrder: 3,
  });
});

test('formularioDeBanner converte banner salvo de volta para o formulario', () => {
  const form = formularioDeBanner({
    id: 5, slot: 'home', title: 'DROP', subtitle: 'Exclusivo', imageUrl: '', linkTo: '/catalogo',
    active: true, startsAt: null, endsAt: null, sortOrder: 2,
  });
  assert.equal(form.title, 'DROP');
  assert.equal(form.sortOrder, '2');
  assert.equal(form.startsAt, '');
  assert.equal(form.endsAt, '');
  assert.equal(form.active, true);
});
