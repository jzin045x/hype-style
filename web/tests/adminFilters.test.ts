import assert from 'node:assert/strict';
import test from 'node:test';

import { filtrarPorEstoque, LIMITE_ESTOQUE_BAIXO, validarProduto } from '../src/adminFilters.ts';

const produtos = [
  { id: 1, stock: 0 },
  { id: 2, stock: 3 },
  { id: 3, stock: 6 },
];

test('filtro de estoque usa somente os números reais cadastrados', () => {
  assert.equal(LIMITE_ESTOQUE_BAIXO, 5);
  assert.deepEqual(filtrarPorEstoque(produtos, 'todos').map((p) => p.id), [1, 2, 3]);
  assert.deepEqual(filtrarPorEstoque(produtos, 'indisponiveis').map((p) => p.id), [1]);
  assert.deepEqual(filtrarPorEstoque(produtos, 'baixo').map((p) => p.id), [1, 2]);
});

test('filtrar estoque não altera a lista original', () => {
  filtrarPorEstoque(produtos, 'indisponiveis');
  assert.deepEqual(produtos.map((p) => p.id), [1, 2, 3]);
});

test('validação bloqueia nome curto, categoria ausente e números inválidos', () => {
  const base = { name: 'Camiseta', categoryId: 1, price: '99', stock: '4' };

  assert.match(String(validarProduto({ ...base, name: 'A' })), /nome/i);
  assert.match(String(validarProduto({ ...base, categoryId: 0 })), /categoria/i);
  assert.match(String(validarProduto({ ...base, price: 'abc' })), /preço/i);
  assert.match(String(validarProduto({ ...base, stock: '-1' })), /estoque/i);
  assert.match(String(validarProduto({ ...base, stock: '2.5' })), /estoque/i);
});

test('validação aceita formulário válido e campos numéricos vazios como zero', () => {
  assert.equal(validarProduto({ name: 'Camiseta', categoryId: 1, price: '99', stock: '4' }), null);
  assert.equal(validarProduto({ name: 'Camiseta', categoryId: 1, price: '', stock: '' }), null);
});
