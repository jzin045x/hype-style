import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const marcas = readFileSync(new URL('../src/marcas.tsx', import.meta.url), 'utf8');
const puma = readFileSync(new URL('../public/logos/puma-symbol.svg', import.meta.url), 'utf8');
const inicioMobile = html.indexOf('@media (max-width: 620px) {');
const fimMobile = html.indexOf('/* MARCAS: lobo inteiro', inicioMobile);
const cssMobile = html.slice(inicioMobile, fimMobile);

test('logo da PUMA é símbolo limpo, sem o nome embutido e duplicado', () => {
  assert.match(marcas, /nome: 'Puma', logo: '\/logos\/puma-symbol\.svg'/);
  assert.match(puma, /viewBox="0 0 24 24"/);
  assert.doesNotMatch(puma, /viewBox="8 32 182 98"/);
});

test('grade de MARCAS no mobile usa duas colunas e cartões compactos', () => {
  assert.match(cssMobile, /#hs-marcas-grade \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\) !important;/);
  assert.match(cssMobile, /#hs-marcas \[data-testid="hs-marca-card"\] \{ min-height: 72px !important;/);
  assert.match(cssMobile, /#hs-marcas \[data-testid="hs-marca-logo"\] \{ width: 80px !important; height: 34px !important;/);
  assert.match(cssMobile, /#hs-marcas \[data-testid="hs-marca-card"\]:last-child \{ grid-column: 1 \/ -1 !important;/);
});

test('MARCAS continua usando seletores estáveis em produção', () => {
  assert.match(marcas, /<View nativeID="hs-marcas">/);
  assert.match(marcas, /data-testid|testID="hs-marca-card"/);
  assert.doesNotMatch(cssMobile, /\[class\*="r-/);
});
