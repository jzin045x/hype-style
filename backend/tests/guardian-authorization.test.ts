import assert from 'node:assert/strict';
import { test } from 'node:test';

// Isolamento igual ao dos testes existentes: nada depende do .env da máquina.
process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-autorizacao';
process.env.REQUIRE_GUARDIAN_CPF = '0';

const {
  IDADE_MINIMA,
  calcularIdade,
  isMenor,
  precisaDeAutorizacao,
  normalizarCodigo,
  gerarCodigo,
  hashToken,
  hashCpf,
  codigoExpirado,
  guardianSchema,
} = await import('../src/routes/guardian-authorization.js');

const hoje = new Date('2026-11-25T12:00:00.000Z');

test('idade é calculada pela data civil, sem fuso horário', () => {
  assert.equal(calcularIdade('2008-11-26', hoje), 17);
  assert.equal(calcularIdade('2008-11-25', hoje), 18);
  assert.equal(calcularIdade('2007-12-31', hoje), 18);
  assert.equal(IDADE_MINIMA, 18);
});

test('data futura e formato inválido não provam maioridade', () => {
  assert.equal(calcularIdade('2027-01-01', hoje), null);
  assert.equal(calcularIdade('2008-02-30', hoje), null);
  assert.equal(calcularIdade('25/11/2008', hoje), null);
  assert.equal(calcularIdade(null, hoje), null);
  assert.equal(calcularIdade(undefined, hoje), null);
});

test('menor é identificado pela idade, não pelo CPF', () => {
  assert.equal(isMenor('2008-11-26', hoje), true);
  assert.equal(isMenor('2008-11-25', hoje), false);
  assert.equal(isMenor(null, hoje), false);
});

test('ausência de data bloqueia; menor só segue com autorização confirmada', () => {
  assert.equal(precisaDeAutorizacao(null, true, hoje), true);
  assert.equal(precisaDeAutorizacao('2008-11-26', false, hoje), true);
  assert.equal(precisaDeAutorizacao('2008-11-26', true, hoje), false);
  assert.equal(precisaDeAutorizacao('2008-11-25', false, hoje), false);
  assert.equal(precisaDeAutorizacao('2027-01-01', true, hoje), true);
});

test('código de uso único é opaco, normalizável e comparável por hash', () => {
  const codigo = gerarCodigo();
  assert.match(codigo, /^[A-Z2-9]{8}$/);
  assert.equal(normalizarCodigo(` ${codigo.toLowerCase()} `), codigo);
  assert.equal(hashToken(codigo), hashToken(` ${codigo.toLowerCase()} `));
  assert.notEqual(hashToken(codigo), hashToken(gerarCodigo()));
  assert.equal(hashToken(codigo).includes(codigo), false);
  assert.notEqual(gerarCodigo(), gerarCodigo());
});

test('CPF é armazenado só como hash e últimos dígitos, nunca em claro', () => {
  const hash = hashCpf('123.456.789-09');
  assert.equal(hash, hashCpf('12345678909'));
  assert.notEqual(hash, hashCpf('12345678908'));
  assert.equal(hash.includes('12345678909'), false);
  assert.equal(hash.length, 64);
});

test('código expirado é recusado; datas inválidas são tratadas como expiradas', () => {
  assert.equal(codigoExpirado('2026-11-25 11:59:00', hoje), true);
  assert.equal(codigoExpirado(new Date('2026-11-25T12:30:00.000Z'), hoje), false);
  assert.equal(codigoExpirado('data-invalida', hoje), true);
});

test('formulário exige nome e e-mail do responsável; CPF é opcional por padrão', () => {
  const basico = guardianSchema.parse({
    guardianName: 'Maria Silva',
    guardianEmail: ' MARIA@EXAMPLE.COM ',
  });
  assert.equal(basico.guardianEmail, 'maria@example.com');
  assert.equal(basico.guardianCpf, undefined);
  assert.throws(() => guardianSchema.parse({ guardianName: 'M', guardianEmail: 'maria@example.com' }));
  assert.throws(() => guardianSchema.parse({ guardianName: 'Maria Silva', guardianEmail: 'invalido' }));
});

test('CPF do responsável, quando informado, precisa ter 11 dígitos', () => {
  assert.throws(() => guardianSchema.parse({
    guardianName: 'Maria Silva', guardianEmail: 'maria@example.com', guardianCpf: '1234',
  }));
  const comCpf = guardianSchema.parse({
    guardianName: 'Maria Silva', guardianEmail: 'maria@example.com', guardianCpf: '123.456.789-09',
  });
  assert.equal(comCpf.guardianCpf, '123.456.789-09');
});
