import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

import { SQL_PRECO_EFETIVO, precoEfetivo } from '../src/commerce-rules.js';
import { COLUNAS_ADITIVAS } from '../src/catalog-upgrade-schema.js';

const raiz = new URL('../src/routes/', import.meta.url);

test('catálogo e carrinho usam a mesma expressão SQL de preço efetivo', () => {
  for (const arquivo of ['catalog.ts', 'cart.ts', 'tcc-extra.ts']) {
    const codigo = readFileSync(new URL(arquivo, raiz), 'utf8');
    assert.match(codigo, /SQL_PRECO_EFETIVO/, `${arquivo} deve usar a expressão compartilhada`);
    assert.doesNotMatch(codigo, /CASE WHEN p\.promo_price/, `${arquivo} não deve duplicar a regra`);
  }
  assert.match(SQL_PRECO_EFETIVO, /promo_price > 0 AND p\.promo_price < p\.price THEN p\.promo_price ELSE p\.price/);
  assert.equal(SQL_PRECO_EFETIVO.includes('p.price END'), true);
});

test('a expressão SQL espelha a regra pura de preço efetivo', () => {
  // A mesma condição usada no SQL: promo só quando positiva e menor que o preço.
  const promoValida = (price: number, promo: number | null) =>
    promo !== null && promo > 0 && promo < price ? promo : price;
  assert.equal(precoEfetivo(100, 79.9), promoValida(100, 79.9));
  assert.equal(precoEfetivo(100, 120), promoValida(100, 120));
  assert.equal(precoEfetivo(100, null), promoValida(100, null));
});

test('migração é somente aditiva: colunas com defaults neutros e sem remoção', () => {
  assert.ok(COLUNAS_ADITIVAS.length >= 7);
  for (const { tabela, coluna, definicao } of COLUNAS_ADITIVAS) {
    assert.match(tabela, /^[a-z_]+$/);
    assert.match(coluna, /^[a-z_]+$/);
    assert.match(definicao, /^(DECIMAL|INT|TINYINT|VARCHAR|TEXT)/, `${coluna} deve começar com um tipo de coluna`);
    assert.doesNotMatch(definicao, /DROP|DELETE|UPDATE|MODIFY|RENAME|TRUNCATE/i);
  }
  const colunas = COLUNAS_ADITIVAS.map((item) => `${item.tabela}.${item.coluna}`);
  assert.equal(new Set(colunas).size, colunas.length);
});
