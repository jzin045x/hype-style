import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (caminho: string) => readFileSync(new URL(caminho, import.meta.url), 'utf8');
const autorizacao = ler('../src/screens/GuardianAuthorization.tsx');
const checkout = ler('../src/screens/Checkout.tsx');
const confirmacao = ler('../src/checkout/ConfirmationStep.tsx');
const api = ler('../src/api.ts');
const html = ler('../index.html');

test('tela de autorização é explicitamente demonstrativa e não solicita CPF', () => {
  assert.match(autorizacao, /DEMONSTRAÇÃO ACADÊMICA/);
  assert.match(autorizacao, /O CPF não é necessário e não é armazenado nesta demonstração/);
  assert.doesNotMatch(autorizacao, /guardianCpf/);
  assert.doesNotMatch(autorizacao, /hash e últimos quatro dígitos/);
  assert.doesNotMatch(autorizacao, /apenas na demonstração local/);
  assert.match(api, /createGuardianAuthorization: \(data: \{ guardianName: string; guardianEmail: string \}\)/);
});

test('código demonstrativo pode ser lido e copiado no celular', () => {
  assert.match(autorizacao, /nativeID="hs-guardian-page"/);
  assert.match(autorizacao, /nativeID="hs-guardian-card"/);
  assert.match(autorizacao, /nativeID="hs-guardian-code-box"/);
  assert.match(autorizacao, /nativeID="hs-guardian-codigo"/);
  assert.match(autorizacao, /nativeID="hs-guardian-aviso"/);
  assert.match(autorizacao, /testID="hs-guardian-copiar"/);
  assert.match(autorizacao, /copiarCodigo/);
  assert.match(autorizacao, /selectable/);

  assert.match(html, /#hs-guardian-page \{ padding-inline: 0 !important/);
  assert.match(html, /#hs-guardian-page > div \{[^}]*padding-inline: 12px !important/);
  assert.match(html, /#hs-guardian-page input \{[^}]*width: 100% !important/);
  assert.match(html, /#hs-guardian-page \[tabindex="0"\] \{[^}]*min-height: 48px !important/);
  assert.match(html, /#hs-guardian-codigo \{[^}]*font-size: clamp\(22px, 7vw, 28px\) !important/);
});

test('checkout demonstrativo valida no backend e não cria pedido real', () => {
  assert.match(checkout, /const modoDemonstracao = new URLSearchParams\(search\)\.get\('demo'\) === '1'/);
  assert.match(autorizacao, /searchParams\.set\('demo', '1'\)/);
  const inicioDemo = checkout.indexOf('if (modoDemonstracao)');
  const status = checkout.indexOf('api.guardianAuthorizationStatus()');
  const pedidoReal = checkout.indexOf('const resultado = await api.checkout(');
  assert.ok(inicioDemo > -1 && status > inicioDemo && status < pedidoReal);
  const ramoDemo = checkout.slice(inicioDemo, pedidoReal);
  assert.match(ramoDemo, /return;/);
  assert.doesNotMatch(ramoDemo, /api\.checkout\(|renderApi\.criarPedido\(/);
  assert.match(checkout, /demonstrativo=\{modoDemonstracao\}/);
  assert.match(checkout, /Nenhum pedido real foi criado/);
});

test('confirmação final usa rótulos de simulação e não mostra pedido real', () => {
  assert.match(confirmacao, /demonstrativo = false/);
  assert.match(confirmacao, /demonstrativo \? 'Simulação concluída' : 'Pedido registrado'/);
  assert.match(confirmacao, /demonstrativo \? 'Pedido demonstrativo'/);
  assert.match(confirmacao, /!demonstrativo \? \(/);
  assert.match(confirmacao, /Nenhum pedido, pagamento ou autorização legal real foi criado/);
  assert.match(confirmacao, /demonstrativo \? 'Pedido demonstrativo' : `Pedido real #\$\{pedido\.id\}`/);
});
