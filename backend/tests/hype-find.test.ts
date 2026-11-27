import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buscaSchema, fotoValida, normalizarCor, normalizarGrupo, statusExterno, termoParaGrupo,
} from '../src/routes/hype-find.js';

test('normalizarCor aceita variações de caixa e espaços, sem inventar cores', () => {
  assert.equal(normalizarCor('azul'), 'Azul');
  assert.equal(normalizarCor('  VERDE  '), 'Verde');
  assert.equal(normalizarCor('Preto'), 'Preto');
  assert.equal(normalizarCor(''), null);
  assert.equal(normalizarCor('azul; DROP TABLE products'), null);
  assert.equal(normalizarCor('dourado'), null);
});

test('status externo é honesto: sem integração e sem resultados falsos', () => {
  const status = statusExterno();
  assert.equal(status.status, 'sem_integracao');
  assert.deepEqual(status.fontes, []);
  assert.match(status.mensagem, /Nenhuma integração externa configurada/);
});

test('normalizarGrupo entende roupas e tênis, sem inventar tipos', () => {
  assert.equal(normalizarGrupo('roupa'), 'roupas');
  assert.equal(normalizarGrupo('ROUPAS'), 'roupas');
  assert.equal(normalizarGrupo('vestuário'), 'roupas');
  assert.equal(normalizarGrupo('tênis'), 'tenis');
  assert.equal(normalizarGrupo('Tenis'), 'tenis');
  assert.equal(normalizarGrupo('calçados'), 'tenis');
  assert.equal(normalizarGrupo('perfume'), null);
  assert.equal(termoParaGrupo('roupa'), 'roupas');
  assert.equal(termoParaGrupo('tênis'), 'tenis');
  assert.equal(termoParaGrupo('camiseta'), null);
});

test('buscaSchema exige ao menos um critério e valida termo, cor, foto e tipo', () => {
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(120, 0x41),
  ]);
  assert.equal(buscaSchema.safeParse({ termo: 'camiseta' }).success, true);
  assert.equal(buscaSchema.safeParse({ cor: 'azul' }).success, true);
  assert.equal(buscaSchema.safeParse({ grupo: 'roupas' }).success, true);
  assert.equal(buscaSchema.safeParse({ foto: `data:image/png;base64,${png.toString('base64')}` }).success, true);
  assert.equal(buscaSchema.safeParse({}).success, false);
  assert.equal(buscaSchema.safeParse({ termo: '   ' }).success, false);
  assert.equal(buscaSchema.safeParse({ termo: 'a'.repeat(121) }).success, false);
  assert.equal(buscaSchema.safeParse({ cor: 'dourado' }).success, false);
  assert.equal(buscaSchema.safeParse({ grupo: 'perfume' }).success, false);
});

test('fotoValida confere o cabeçalho real e nunca aceita PDF como imagem', () => {
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(120, 0x41),
  ]);
  assert.equal(fotoValida(`data:image/png;base64,${png.toString('base64')}`), true);
  assert.equal(fotoValida(`data:application/pdf;base64,${png.toString('base64')}`), false);
  assert.equal(fotoValida('data:image/png;base64,Qk5H'), false);
  assert.equal(fotoValida('txt simples'), false);
});


test('referências ilustrativas são seguras: sem preço, loja, URL ou marca real', async () => {
  const { selecionarReferenciasIlustrativas, analisarBusca } = await import('../src/hype-find-references.js');
  const refs = selecionarReferenciasIlustrativas({ termo: 'camiseta street', cor: 'Preto', grupo: 'roupas' });
  assert.ok(refs.length > 0);
  for (const ref of refs) {
    assert.equal(ref.kind, 'ILUSTRATIVO');
    assert.ok(ref.imageUrl.startsWith('/hype-find/refs/'));
    assert.match(ref.disclaimer, /ilustrativa/i);
    assert.equal('price' in ref, false);
    assert.equal('storeName' in ref, false);
    assert.equal('productUrl' in ref, false);
    assert.equal(/nike|adidas|puma|new balance/i.test(ref.title + ' ' + ref.descricao), false);
  }
  const analise = analisarBusca({ termo: 'camiseta oversized', cor: 'Preto', grupo: 'roupas', temFoto: false });
  assert.equal(analise.tipo.valor, 'Roupas');
  assert.equal(analise.cor.valor, 'Preto');
  assert.match(analise.observacao, /heurística/i);
});
