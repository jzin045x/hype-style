import assert from 'node:assert/strict';
import test from 'node:test';

import { calcularDesconto } from '../src/checkout/coupons.ts';
import type { CheckoutCoupon } from '../src/checkout/types.ts';

const base = {
  code: 'HYPE20',
  percent: 0,
  minValue: 0,
  maxDiscount: null,
  validFrom: null,
  validUntil: null,
  eligibleProducts: null,
  eligibleCategories: null,
  usageLimit: null,
  usedCount: 0,
  exclusiveCustomers: null,
  stackable: false,
  conditionsText: null,
};

const itens = [{ product_id: 1, subtotal: 200 }];

test('cupom de valor fixo desconta o valor cadastrado', () => {
  const cupom = { ...base, discountType: 'fixed', fixedValue: 20 } as CheckoutCoupon;
  const resultado = calcularDesconto({ subtotal: 200, itens, cupom, usarDoador: false });
  assert.equal(resultado.desconto, 20);
  assert.equal(resultado.total, 180);
  assert.equal(resultado.percentual, 0);
});

test('cupom fixo respeita o teto e o próprio subtotal', () => {
  const comTeto = { ...base, discountType: 'fixed', fixedValue: 50, maxDiscount: 15 } as CheckoutCoupon;
  assert.equal(calcularDesconto({ subtotal: 200, itens, cupom: comTeto, usarDoador: false }).desconto, 15);
  const maiorQueSubtotal = { ...base, discountType: 'fixed', fixedValue: 500 } as CheckoutCoupon;
  const resultado = calcularDesconto({ subtotal: 200, itens, cupom: maiorQueSubtotal, usarDoador: false });
  assert.equal(resultado.desconto, 200);
  assert.equal(resultado.total, 0);
});

test('cupom percentual continua com a regra atual', () => {
  const cupom = { ...base, percent: 10 } as CheckoutCoupon;
  assert.equal(calcularDesconto({ subtotal: 200, itens, cupom, usarDoador: false }).desconto, 20);
});

test('cupom fixo limita o desconto à base dos produtos elegíveis', () => {
  const cupom = {
    ...base, discountType: 'fixed', fixedValue: 50,
    eligibleProducts: [{ id: 1, name: 'Produto A' }],
  } as CheckoutCoupon;
  const itensElegiveis = [
    { product_id: 1, subtotal: 30 },
    { product_id: 2, subtotal: 200 },
  ];
  const resultado = calcularDesconto({ subtotal: 230, itens: itensElegiveis, cupom, usarDoador: false });
  assert.equal(resultado.desconto, 30);
  assert.equal(resultado.total, 200);
});
