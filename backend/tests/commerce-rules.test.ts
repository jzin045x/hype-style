import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  calcularDescontoCupom,
  normalizarVariantes,
  precoEfetivo,
  variantesParaFiltros,
} from '../src/commerce-rules.js';

test('precoEfetivo usa o promocional apenas quando ele é menor e válido', () => {
  assert.equal(precoEfetivo(100, 79.9), 79.9);
  assert.equal(precoEfetivo(100, null), 100);
  assert.equal(precoEfetivo(100, 120), 100);
  assert.equal(precoEfetivo(100, 0), 100);
  assert.equal(precoEfetivo(100, 'abc'), 100);
  assert.equal(precoEfetivo('89.99'), 89.99);
});

test('calcularDescontoCupom respeita valor fixo, teto e o próprio subtotal', () => {
  assert.equal(calcularDescontoCupom({ tipo: 'percent', percent: 15, base: 200, teto: null }), 30);
  assert.equal(calcularDescontoCupom({ tipo: 'fixed', fixedValue: 25, base: 200, teto: null }), 25);
  assert.equal(calcularDescontoCupom({ tipo: 'fixed', fixedValue: 80, base: 50, teto: null }), 50);
  assert.equal(calcularDescontoCupom({ tipo: 'fixed', fixedValue: 80, base: 200, teto: 40 }), 40);
  assert.equal(calcularDescontoCupom({ tipo: 'fixed', fixedValue: null, base: 200, teto: null }), 0);
  assert.equal(calcularDescontoCupom({ tipo: 'fixed', fixedValue: -10, base: 200, teto: null }), 0);
});

test('normalizarVariantes remove duplicatas, campos vazios e lixo sem quebrar', () => {
  const entrada = JSON.stringify([
    { size: ' M ', color: 'Preto', stock: 4 },
    { size: 'M', color: 'preto', stock: 9 },
    { size: '', color: 'Azul' },
    { size: 'G' },
  ]);
  assert.deepEqual(normalizarVariantes(entrada), [
    { size: 'M', color: 'Preto', stock: 4 },
  ]);
  assert.deepEqual(normalizarVariantes('{invalido'), []);
  assert.deepEqual(normalizarVariantes(null), []);
});

test('variantesParaFiltros preserva tamanhos e cores para o filtro atual', () => {
  const variantes = [
    { size: 'M', color: 'Preto', stock: 1 },
    { size: 'G', color: 'Azul', stock: 2 },
  ];
  assert.deepEqual(variantesParaFiltros(variantes), {
    sizes: 'M,G',
    colors: 'Preto,Azul',
  });
});
