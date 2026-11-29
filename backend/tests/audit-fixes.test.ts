import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';

// Isolamento igual ao dos testes existentes: nada depende do .env da máquina.
process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-auditoria';
process.env.ADMIN_EMAILS ??= 'admin@example.test';

const { possuiAutorizacaoConfirmada } = await import('../src/routes/guardian-authorization.js');
const { hypeFindRouter } = await import('../src/routes/hype-find.js');
const { productCreateSchema } = await import('../src/routes/admin.js');
const { chaveTextoValida, slotValido } = await import('../src/routes/site-content.js');

test('autorização confirmada não é ignorada por um registro mais recente pendente', () => {
  assert.equal(possuiAutorizacaoConfirmada([
    { status: 'pending' },
    { status: 'confirmed' },
  ]), true);
  assert.equal(possuiAutorizacaoConfirmada([
    { status: 'revoked' },
    { status: 'confirmed' },
  ]), true);
  assert.equal(possuiAutorizacaoConfirmada([
    { status: 'pending' },
    { status: 'revoked' },
  ]), false);
  assert.equal(possuiAutorizacaoConfirmada([]), false);
});

test('GET /api/hype-find/status é público, mas o histórico continua protegido', async (t) => {
  const app = express();
  app.use('/api/hype-find', hypeFindRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));

  const endereco = server.address();
  assert.ok(endereco && typeof endereco !== 'string');
  const base = `http://127.0.0.1:${endereco.port}/api/hype-find`;

  const status = await fetch(`${base}/status`);
  assert.equal(status.status, 200);
  const corpo = await status.json() as { status: string; fontes: string[]; buscaInterna: string };
  assert.equal(corpo.status, 'sem_integracao');
  assert.deepEqual(corpo.fontes, []);
  assert.equal(corpo.buscaInterna, 'disponivel');

  const historico = await fetch(`${base}/me`);
  assert.equal(historico.status, 401);
});

test('criação de produto aceita rascunho e mantém publicado por padrão', () => {
  const basico = { name: 'Produto de teste', categoryId: 1, price: 10, stock: 1 };
  assert.equal(productCreateSchema.parse(basico).status, 'published');
  assert.equal(productCreateSchema.parse({ ...basico, status: 'draft' }).status, 'draft');
  assert.equal(productCreateSchema.safeParse({ ...basico, status: 'invalido' }).success, false);
});

test('slots aceitos pelo ADMIN cabem na coluna site_assets.slot', () => {
  assert.equal(slotValido('a'.repeat(40)), true);
  assert.equal(slotValido('a'.repeat(41)), false);
});

test('textos do ADMIN aceitam chaves em camelCase usadas pelo site', () => {
  assert.equal(chaveTextoValida('home.heroEyebrow'), true);
  assert.equal(chaveTextoValida('equipe.hypeFindTitulo'), true);
  assert.equal(chaveTextoValida('home.hero-title'), true);
  assert.equal(chaveTextoValida('chave com espaco'), false);
  assert.equal(chaveTextoValida('chave;DROP TABLE site_content'), false);
  assert.equal(chaveTextoValida(''), false);
  assert.equal(chaveTextoValida('a'.repeat(81)), false);
});
