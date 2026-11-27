import assert from 'node:assert/strict';
import { test } from 'node:test';

// Configuração isolada: o teste não depende do .env da máquina e não usa
// e-mails reais. dotenv não sobrescreve variáveis já definidas.
process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-admin';
process.env.ADMIN_EMAILS = 'liberado@example.test,outro@example.test';

const { config } = await import('../src/config.js');
const { emailAutorizadoNoPainel, usuarioPublico } = await import('../src/routes/auth.js');
const { isAdminAutorizado, requireAdmin, signToken } = await import('../src/middleware/auth.js');
const typeUser = {
  id: 1, name: 'Teste', email: 'liberado@example.test', password_hash: 'x',
  role: 'customer' as const, is_elderly: 0, is_disabled: 0, created_at: '2026-01-01',
};

function executarAdmin(user: { id: number; role: 'customer' | 'admin'; email?: string }) {
  const req = {
    headers: { authorization: `Bearer ${signToken(user)}` },
  } as never;
  let status = 0;
  let mensagem = '';
  let passou = false;
  const res = {
    status(codigo: number) {
      status = codigo;
      return this;
    },
    json(corpo: { error?: string }) {
      mensagem = corpo.error ?? '';
      return this;
    },
  } as never;
  requireAdmin(req, res, () => { passou = true; });
  return { status, mensagem, passou };
}

test('allowlist vem do ambiente e usa apenas domínio de teste', () => {
  assert.deepEqual(config.adminEmails, ['liberado@example.test', 'outro@example.test']);
  assert.equal(emailAutorizadoNoPainel('  LIBERADO@Example.test '), true);
  assert.equal(emailAutorizadoNoPainel('fora@example.test'), false);
});

test('login normal devolve o papel do banco: não promove ninguém', () => {
  assert.equal(usuarioPublico(typeUser).role, 'customer');
  const promovido = usuarioPublico({ ...typeUser, role: 'admin' });
  assert.equal(promovido.role, 'admin');
});

test('declaracoes opcionais do cadastro chegam ao perfil publico', () => {
  const idoso = usuarioPublico({ ...typeUser, is_elderly: 1 });
  const pcd = usuarioPublico({ ...typeUser, is_disabled: 1 });
  assert.equal(idoso.isElderly, true);
  assert.equal(idoso.isDisabled, false);
  assert.equal(pcd.isElderly, false);
  assert.equal(pcd.isDisabled, true);
  assert.equal(usuarioPublico(typeUser).isElderly, false);
});

test('isAdminAutorizado exige papel admin e e-mail da allowlist', () => {
  assert.equal(isAdminAutorizado({ id: 1, role: 'admin', email: 'liberado@example.test' }), true);
  assert.equal(isAdminAutorizado({ id: 1, role: 'customer', email: 'liberado@example.test' }), false);
  assert.equal(isAdminAutorizado({ id: 1, role: 'admin', email: 'fora@example.test' }), false);
  assert.equal(isAdminAutorizado({ id: 1, role: 'admin' }), false);
});

test('requireAdmin aceita token administrativo da allowlist', () => {
  const resultado = executarAdmin({ id: 1, role: 'admin', email: 'liberado@example.test' });
  assert.equal(resultado.passou, true);
  assert.equal(resultado.status, 0);
});

test('requireAdmin nega cliente comum mesmo com e-mail autorizado', () => {
  const resultado = executarAdmin({ id: 1, role: 'customer', email: 'liberado@example.test' });
  assert.equal(resultado.passou, false);
  assert.equal(resultado.status, 403);
  assert.match(resultado.mensagem, /restrito/i);
});

test('requireAdmin nega admin fora da allowlist e token sem e-mail', () => {
  const fora = executarAdmin({ id: 1, role: 'admin', email: 'fora@example.test' });
  assert.equal(fora.status, 403);
  const semEmail = executarAdmin({ id: 1, role: 'admin' });
  assert.equal(semEmail.status, 403);
});
