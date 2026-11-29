import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categoryCreateSchema } from '../src/routes/admin-categories.js';
import { productCreateSchema } from '../src/routes/admin.js';

const produto = {
  name: 'Camiseta Teste',
  categoryId: 1,
  price: 100,
  stock: 2,
  imageUrl: '/assets/teste.jpg',
};

test('produto aceita preço promocional, ordem e variantes estruturadas', () => {
  const resultado = productCreateSchema.parse({
    ...produto,
    promoPrice: 79.9,
    sortOrder: 3,
    variants: [{ size: 'M', color: 'Preto', stock: 1 }],
  });
  assert.equal(resultado.promoPrice, 79.9);
  assert.equal(resultado.sortOrder, 3);
  assert.deepEqual(resultado.variants, [{ size: 'M', color: 'Preto', stock: 1 }]);
});

test('produto rejeita preço promocional negativo e variante sem tamanho/cor', () => {
  assert.equal(productCreateSchema.safeParse({ ...produto, promoPrice: -1 }).success, false);
  assert.equal(productCreateSchema.safeParse({ ...produto, variants: [{ size: 'M' }] }).success, false);
});

test('categoria aceita ativo e ordem com padrões neutros', () => {
  const categoria = categoryCreateSchema.parse({ name: 'Nova Categoria' });
  assert.equal(categoria.slug, undefined);
  assert.equal(categoria.active, true);
  assert.equal(categoria.sortOrder, 0);
  assert.equal(categoryCreateSchema.parse({ name: 'Nova Categoria', active: false, sortOrder: 7 }).active, false);
});
