import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

import { calcularDesconto } from '../src/checkout/coupons.ts';
import { CUPOM_CARIDADE_DEMO, dadosDoadorCompletos, itensFaltantesDemo } from '../src/checkout/donorDemo.ts';

const completo = { usarDoador: true, carteirinha: '12345', comprovante: 'data:image/png;base64,abc' };
const itens = [{ product_id: 1, subtotal: 200 }];

test('demo: CARIDADE é o código da demonstração', () => {
  assert.equal(CUPOM_CARIDADE_DEMO, 'CARIDADE');
});

test('demo: com doador, número e imagem não falta nada', () => {
  assert.deepEqual(itensFaltantesDemo(completo), []);
});

test('demo: número preenchido sem imagem pede o comprovante', () => {
  const faltantes = itensFaltantesDemo({ ...completo, comprovante: '' });
  assert.ok(faltantes.includes('Anexe uma imagem de comprovante.'));
  assert.equal(faltantes.some((texto) => texto.includes('Preencha o número')), false);
});

test('demo: imagem anexada sem número pede a carteirinha', () => {
  const faltantes = itensFaltantesDemo({ ...completo, carteirinha: '' });
  assert.ok(faltantes.includes('Preencha o número da carteirinha.'));
});

test('demo: doador desmarcado pede a opção de doador', () => {
  const faltantes = itensFaltantesDemo({ ...completo, usarDoador: false });
  assert.ok(faltantes.includes('Selecione a opção de doador.'));
});

test('demo: qualquer número e qualquer imagem são aceitos', () => {
  const resultado = dadosDoadorCompletos({
    modoDemonstracao: true, isDonor: true, usarDoador: true,
    carteirinha: '1', comprovante: 'data:image/gif;base64,cualquier',
  });
  assert.equal(resultado, true);
});

test('checkout normal mantém a regra de carteirinha com 4 caracteres', () => {
  const base = {
    modoDemonstracao: false, isDonor: true, usarDoador: true, comprovante: 'data:image/png;base64,abc',
  };
  assert.equal(dadosDoadorCompletos({ ...base, carteirinha: '1' }), false);
  assert.equal(dadosDoadorCompletos({ ...base, carteirinha: '12345' }), true);
});

test('demo: benefício do doador aplica 35% uma única vez', () => {
  const resultado = calcularDesconto({ subtotal: 200, itens, cupom: undefined, usarDoador: true });
  assert.equal(resultado.desconto, 70);
  assert.equal(resultado.total, 130);
  assert.equal(resultado.codigo, 'DOADOR35');
});

test('demo: outros cupons continuam com o desconto cadastrado', () => {
  const cupom = {
    code: 'HYPE15', percent: 15, minValue: 0, maxDiscount: null, validFrom: null, validUntil: null,
    eligibleProducts: null, eligibleCategories: null, usageLimit: null, usedCount: 0,
    exclusiveCustomers: null, stackable: false, conditionsText: null,
  };
  assert.equal(calcularDesconto({ subtotal: 200, itens, cupom, usarDoador: false }).desconto, 30);
});

test('carteirinha ilustrativa usa dados fictícios e marca a demonstração', () => {
  const svg = readFileSync(new URL('../public/assets/carteirinha-doador-demo.svg', import.meta.url), 'utf8');
  assert.ok(svg.includes('12345'));
  assert.ok(svg.includes('DEMONSTRAÇÃO ACADÊMICA'));
});

test('comprovante no demo mostra a prévia da imagem anexada', () => {
  const codigo = readFileSync(new URL('../src/checkout/DonorProof.tsx', import.meta.url), 'utf8');
  assert.ok(codigo.includes('modoDemonstracao'));
  assert.ok(codigo.includes('<img'));
});

test('integração: checkout usa o helper e mantém CARIDADE apenas no demo', () => {
  const codigo = readFileSync(new URL('../src/screens/Checkout.tsx', import.meta.url), 'utf8');
  assert.ok(codigo.includes('dadosDoadorCompletos('));
  assert.ok(codigo.includes('itensFaltantesDemo('));
  assert.ok(codigo.includes('modoDemonstracao={modoDemonstracao}'));
  assert.ok(codigo.includes('CUPOM_CARIDADE_DEMO'));
  assert.ok(codigo.includes('Cupom disponível apenas na demonstração acadêmica.'));
});

test('demo: finalizar não reaplica a regra real de 4 caracteres na carteirinha', () => {
  const codigo = readFileSync(new URL('../src/screens/Checkout.tsx', import.meta.url), 'utf8');
  assert.ok(codigo.includes('if (!modoDemonstracao && usarDoador && isDonor && donorCard.trim().length < 4)'));
});

test('demo: CARIDADE continua no campo quando o doador é completado depois', () => {
  const codigo = readFileSync(new URL('../src/screens/Checkout.tsx', import.meta.url), 'utf8');
  const defineCodigo = (codigo.match(/setCoupon\(CUPOM_CARIDADE_DEMO\)/g) ?? []).length;
  const preservaCodigo = (codigo.match(/modoDemonstracao && codigo === CUPOM_CARIDADE_DEMO/g) ?? []).length;
  assert.ok(defineCodigo >= 2, 'clicar em CARIDADE incompleto deve manter o código no campo');
  assert.ok(preservaCodigo >= 2, 'marcar doador e autoaplicar não podem trocar CARIDADE por DOADOR35');
});
