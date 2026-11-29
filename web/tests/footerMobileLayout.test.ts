import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../src/Layout.tsx', import.meta.url), 'utf8');
const components = readFileSync(new URL('../src/components.tsx', import.meta.url), 'utf8');
const redes = readFileSync(new URL('../src/screens/RedeSocial.tsx', import.meta.url), 'utf8');

test('rodapé mobile usa ID estável em vez de classe gerada pelo React Native Web', () => {
  assert.match(layout, /nativeID="hs-footer-grid"/);
  assert.match(html, /#hs-footer-grid\s*\{[^}]*flex-direction:\s*column\s*!important/);
  assert.match(html, /#hs-footer-grid\s*>\s*\*\s*\{[^}]*min-width:\s*0\s*!important/);
  assert.doesNotMatch(html, /#hs-footer\s+\[class\*="r-flexDirection-18u37iz"\]/);
});

test('cabeçalho 621-900px usa a gaveta em vez da nav que transborda', () => {
  assert.match(html, /@media\s*\(min-width:\s*621px\)\s*and\s*\(max-width:\s*900px\)/);
  assert.match(html, /#hs-header\s*>\s*div\s*>\s*#hs-nav-wrap\s*\{[^}]*display:\s*none\s*!important/);
});

test('cabeçalho de seção da Home quebra por palavras no mobile', () => {
  assert.match(components, /<View nativeID="hs-section-head"/);
  assert.match(html, /#hs-section-head\s*\{[^}]*flex-direction:\s*column\s*!important/);
  assert.match(html, /#hs-section-head\s*>\s*\*\s*\{[^}]*width:\s*100%\s*!important/);
});

test('perfil de rede social empilha avatar e dados no mobile', () => {
  assert.match(redes, /nativeID="hs-redes-header"/);
  assert.match(redes, /nativeID="hs-redes-dados"/);
  assert.match(html, /#hs-redes-header\s*\{[^}]*flex-direction:\s*column\s*!important/);
  assert.match(html, /#hs-redes-page\s*\{[^}]*padding-inline:\s*0\s*!important/);
});
