import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Carrega o .env da raiz do backend, independentemente do diretorio atual.
const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, '../.env') });

function obrigatorio(nome: string, valor: string | undefined): string {
  if (!valor || !valor.trim()) {
    throw new Error(
      `Variavel de ambiente obrigatoria nao definida: ${nome}. ` +
      'Copie backend/.env.example para backend/.env e preencha os valores.',
    );
  }
  return valor.trim();
}

/**
 * Configuracao centralizada. Nenhuma credencial fica gravada no codigo:
 * todas vem do .env, carregado antes de qualquer modulo usar esses valores.
 */
export const config = {
  port: Number(process.env.PORT ?? 3000),
  db: {
    host: obrigatorio('DB_HOST', process.env.DB_HOST),
    port: Number(obrigatorio('DB_PORT', process.env.DB_PORT ?? '3306')),
    user: obrigatorio('DB_USER', process.env.DB_USER),
    password: obrigatorio('DB_PASSWORD', process.env.DB_PASSWORD),
    name: obrigatorio('DB_NAME', process.env.DB_NAME),
  },
  jwt: {
    secret: obrigatorio('JWT_SECRET', process.env.JWT_SECRET),
    expiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  },
  // Configurações de produção. Vazias em desenvolvimento local.
  corsOrigins: (process.env.CORS_ORIGIN ?? '').split(',').map((item) => item.trim()).filter(Boolean),
  renderJwtSecret: process.env.RENDER_JWT_SECRET?.trim() ?? '',
  bootstrapAdminSecret: process.env.BOOTSTRAP_ADMIN_SECRET?.trim() ?? '',
  adminPassword: process.env.ADMIN_PASSWORD?.trim() ?? '',
  // Tokens, códigos e aprovações simuladas existem apenas fora de produção.
  demoMode: process.env.NODE_ENV !== 'production',
  // CPF do responsável é opcional por padrão (minimização de dados na LGPD).
  requireGuardianCpf: process.env.REQUIRE_GUARDIAN_CPF === '1',
  allowDestructiveSetup: process.env.ALLOW_DESTRUCTIVE_SETUP === '1',
  // Produtos de exemplo do TCC nao sao desejados no catalogo: so entram se
  // explicitamente habilitado. Por padrao a migracao e apenas aditiva.
  seedTccProducts: process.env.SEED_TCC_PRODUCTS === '1',
  // lista fixa de contas autorizadas no painel (nunca fica no codigo-fonte).
  adminEmails: (process.env.ADMIN_EMAILS ?? '').split(',')
    .map((item) => item.trim().toLowerCase()).filter(Boolean),
  hypeFind: {
    // Imagens privadas do HYPE FIND: nunca servidas por /uploads/static.
    storageDir: process.env.HYPE_FIND_STORAGE_DIR?.trim() || '',
    imageMaxMb: Math.max(1, Number(process.env.HYPE_FIND_IMAGE_MAX_MB ?? 8)),
    imageTtlDays: Math.max(1, Number(process.env.HYPE_FIND_IMAGE_TTL_DAYS ?? 30)),
    externalProvider: (process.env.HYPE_FIND_EXTERNAL_PROVIDER?.trim() || 'none').toLowerCase(),
  },
} as const;
