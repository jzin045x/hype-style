import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cupomSchema } from '../src/routes/admin-coupons.js';
import { comprovanteValido } from '../src/routes/orders.js';

const basico = {
  code: 'hype15',
  percent: 15,
};

function dataUrl(mime: string, cabecalho: Buffer): string {
  const bytes = Buffer.concat([cabecalho, Buffer.alloc(120, 0x41)]);
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

test('cupomSchema aceita o mínimo e aplica padrões sem inventar condições', () => {
  const resultado = cupomSchema.parse(basico);
  assert.equal(resultado.code, 'HYPE15');
  assert.equal(resultado.percent, 15);
  assert.equal(resultado.active, true);
  assert.equal(resultado.minValue, 0);
  assert.equal(resultado.stackable, false);
  assert.equal(resultado.maxDiscount, undefined);
  assert.equal(resultado.conditionsText, undefined);
});

test('cupomSchema guarda teto, validade, limites, produtos, categorias e exclusividade', () => {
  const resultado = cupomSchema.parse({
    ...basico,
    maxDiscount: 50,
    validFrom: '2026-01-01',
    validUntil: '2026-12-31',
    eligibleProducts: [3, 7],
    eligibleCategories: [2],
    usageLimit: 100,
    exclusiveCustomers: [18, 'doador@email.com'],
    stackable: true,
    conditionsText: 'Somente doadores.',
  });
  assert.equal(resultado.maxDiscount, 50);
  assert.deepEqual(resultado.eligibleProducts, [3, 7]);
  assert.deepEqual(resultado.eligibleCategories, [2]);
  assert.deepEqual(resultado.exclusiveCustomers, [18, 'doador@email.com']);
  assert.equal(resultado.stackable, true);
});

test('cupomSchema rejeita código inválido, percentual fora da faixa e datas invertidas', () => {
  assert.equal(cupomSchema.safeParse({ ...basico, code: 'COM ESPAÇO' }).success, false);
  assert.equal(cupomSchema.safeParse({ ...basico, percent: 101 }).success, false);
  assert.equal(cupomSchema.safeParse({ ...basico, percent: 0 }).success, false);
  assert.equal(cupomSchema.safeParse({ ...basico, validFrom: '2026-12-01', validUntil: '2026-01-01' }).success, false);
});

test('cupomSchema aceita valor fixo sem percentual e aplica padrão percentual', () => {
  const resultado = cupomSchema.parse({ code: 'hype20', discountType: 'fixed', fixedValue: 20 });
  assert.equal(resultado.discountType, 'fixed');
  assert.equal(resultado.fixedValue, 20);
  assert.equal(cupomSchema.parse(basico).discountType, 'percent');
});

test('cupomSchema exige valor positivo no cupom fixo e rejeita tipo desconhecido', () => {
  assert.equal(cupomSchema.safeParse({ code: 'hype20', discountType: 'fixed' }).success, false);
  assert.equal(cupomSchema.safeParse({ code: 'hype20', discountType: 'fixed', fixedValue: 0 }).success, false);
  assert.equal(cupomSchema.safeParse({ ...basico, discountType: 'percentual' }).success, false);
});

test('comprovanteValido aceita PNG, JPEG, WebP e PDF pelo cabeçalho real', () => {
  assert.equal(comprovanteValido(dataUrl('image/png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))), true);
  assert.equal(comprovanteValido(dataUrl('image/jpeg', Buffer.from([0xff, 0xd8, 0xff]))), true);
  assert.equal(comprovanteValido(dataUrl('image/webp', Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]))), true);
  assert.equal(comprovanteValido(dataUrl('application/pdf', Buffer.from('%PDF'))), true);
});

test('comprovanteValido recusa MIME mentiroso, formato Curto e arquivo grande', () => {
  assert.equal(comprovanteValido(dataUrl('image/png', Buffer.from('%PDF'))), false);
  assert.equal(comprovanteValido(dataUrl('image/gif', Buffer.from('GIF89a'))), false);
  assert.equal(comprovanteValido('texto simples'), false);
  assert.equal(comprovanteValido(`data:application/pdf;base64,${Buffer.alloc(1_600_000).toString('base64')}`), false);
});
