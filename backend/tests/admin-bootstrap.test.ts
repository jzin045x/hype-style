import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'teste';
process.env.DB_PASSWORD ??= 'teste';
process.env.DB_NAME ??= 'teste';
process.env.JWT_SECRET ??= 'segredo-de-teste-bootstrap';
process.env.BOOTSTRAP_ADMIN_SECRET = '  ' + 'y'.repeat(32) + '  ';

const { config } = await import('../src/config.js');

test('config expõe o segredo temporário trimado, sem torná-lo obrigatório', () => {
  assert.equal(config.bootstrapAdminSecret, 'y'.repeat(32));
});
