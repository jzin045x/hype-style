import assert from 'node:assert/strict';
import test from 'node:test';

import { coresDisponiveis } from '../src/catalogFilters.ts';

type Produto = { colors?: string | null };

test('cores vêm só dos atributos reais dos produtos e preservam a ordem de aparição', () => {
  const produtos: Produto[] = [
    { colors: 'Preto, Branco' },
    { colors: 'Azul, Preto' },
    { colors: null },
    { colors: '' },
    {},
  ];

  assert.deepEqual(coresDisponiveis(produtos), ['Preto', 'Branco', 'Azul']);
});

test('não duplica a mesma cor com caixa ou espaços diferentes', () => {
  assert.deepEqual(coresDisponiveis([{ colors: 'preto, PRETO , Branco' }]), ['preto', 'Branco']);
});

test('remove espaços internos para casar com o filtro do backend', () => {
  assert.deepEqual(coresDisponiveis([{ colors: 'Azul Marinho, Preto' }]), ['AzulMarinho', 'Preto']);
});

test('sem atributo de cor não inventa opções', () => {
  assert.deepEqual(coresDisponiveis([{ colors: null }, { colors: '' }, {}]), []);
});
