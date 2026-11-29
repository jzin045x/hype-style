import assert from 'node:assert/strict';
import test from 'node:test';

import { linkBannerValido, posicaoLogo, textosDaHome } from '../src/adminHelpers.ts';

test('posicaoLogo devolve estilo vazio quando o slot nunca foi posicionado', () => {
  assert.deepEqual(posicaoLogo(undefined), {});
  assert.deepEqual(posicaoLogo({
    slot: 'logo', imageUrl: '/uploads/site/x.png', posX: 30, posY: 70, widthPct: 25,
    positioned: false, visible: true,
  }), {});
});

test('posicaoLogo converte porcentagens para estilo CSS', () => {
  const estilo = posicaoLogo({
    slot: 'logo', imageUrl: '/uploads/site/x.png', posX: 30, posY: 70, widthPct: 25,
    positioned: true, visible: true,
  });
  assert.deepEqual(estilo, { left: '30%', top: '70%', width: '25%' });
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
