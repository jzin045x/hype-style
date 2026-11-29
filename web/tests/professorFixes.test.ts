import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (caminho: string) => readFileSync(new URL(caminho, import.meta.url), 'utf8');
const agenda = ler('../src/theme-schedule.ts');
const sazonal = ler('../src/seasonal.tsx');
const home = ler('../src/screens/Home.tsx');
const produto = ler('../src/screens/Product.tsx');
const catalogo = ler('../src/screens/Catalog.tsx');
const admin = ler('../src/screens/Admin.tsx');
const indexHtml = ler('../index.html');

test('setembro é 7 de Setembro / Independência do Brasil', () => {
  assert.match(agenda, /ocasiao: '7 de Setembro'/);
  assert.match(sazonal, /label: '7 de Setembro'/);
  assert.match(sazonal, /bannerTitle: 'INDEPEND[ÊE]NCIA DO BRASIL'/);
  assert.match(sazonal, /badge: '7 DE SETEMBRO'/);
  assert.doesNotMatch(agenda + sazonal, /Setembro Amarelo/);
});

test('célula da grade de destaques não estica na última linha', () => {
  assert.doesNotMatch(home, /style=\{\{ flex: 1, minWidth: 265 \}\}/);
  assert.match(home, /flexBasis: 265/);
  assert.match(home, /maxWidth: '100%'/);
  assert.doesNotMatch(indexHtml, /#hs-destaques-cell \{ flex: 1 /);
  assert.match(indexHtml, /#hs-destaques-cell \{ flex: 0 1 calc\(50% - 9px\)/);
});

test('seletor de cor removido da página do produto', () => {
  assert.doesNotMatch(produto, /setCor|cores\.map|Cor<\/Text>/);
});

test('filtro de cor removido do catálogo', () => {
  assert.doesNotMatch(catalogo, /coresDisponiveis|CORES|params\.get\('cor'\)|Cor<\/Text>/);
});

test('campos de cor removidos do cadastro e da edição', () => {
  assert.doesNotMatch(admin, /label="Cores"|variante\.color|colors: form\.colors/);
});
