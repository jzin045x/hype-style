import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { checkConnection } from './db.js';
import { garantirSchemaCatalogo } from './catalog-upgrade-schema.js';
import { authRouter } from './routes/auth.js';
import { renderAuthRouter } from './routes/render-auth.js';
import { tccRouter } from './routes/tcc-extra.js';
import { catalogRouter } from './routes/catalog.js';
import { cartRouter } from './routes/cart.js';
import { ordersRouter } from './routes/orders.js';
import { guardianAuthorizationRouter } from './routes/guardian-authorization.js';
import { hypeFindRouter } from './routes/hype-find.js';
import { meuCatalogoRouter } from './routes/meu-catalogo.js';
import { adminRouter } from './routes/admin.js';
import { adminImportRouter } from './routes/admin-import.js';
import { adminCouponsRouter } from './routes/admin-coupons.js';
import { adminSiteContentRouter, siteContentRouter } from './routes/site-content.js';
import { adminSiteConfigRouter, siteConfigRouter } from './routes/site-config.js';
import { adminCategoriesRouter } from './routes/admin-categories.js';
import { bannersRouter } from './routes/banners.js';
import { adminBannersRouter } from './routes/admin-banners.js';
import { config } from './config.js';
import { limitar } from './middleware/rate-limit.js';
import './types.js';

dotenv.config();

const app = express();
const port = config.port;
const currentDir = path.dirname(fileURLToPath(import.meta.url));
// Produce sempre o build do React (web/dist). O diretorio frontend/ legado so
// serve como fallback quando o build ainda nao foi gerado nesta maquina.
const buildDir = path.resolve(currentDir, '../../web/dist');
const legacyDir = path.resolve(currentDir, '../../frontend');
const frontendDir = fs.existsSync(path.join(buildDir, 'index.html')) ? buildDir : legacyDir;
// Fotos enviadas pelo importador ficam fora de web/public (evita EBUSY do Vite).
const uploadsDir = path.resolve(currentDir, '../../uploads');

// Em producao, apenas as origens declaradas em CORS_ORIGIN podem chamar a API.
// Requisicoes same-origin (sem header Origin) continuam funcionando normalmente.
const origensPermitidas = config.corsOrigins.length
  ? config.corsOrigins
  : process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || origensPermitidas.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
}));
// Comprovante de doador vai em data URL: 1,5 MB de arquivo vira ~2 MB em base64.
app.use(express.json({ limit: '3mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await checkConnection();
    await garantirSchemaCatalogo();
    res.json({ ok: true, service: 'hype-style-api' });
  } catch {
    res.status(503).json({ ok: false, error: 'Banco de dados indisponível.' });
  }
});

// Tentativas de login e recuperação têm limite por IP + e-mail normalizado.
const limiteLogin = limitar({ nome: 'login', janelaMs: 15 * 60_000, max: 30 });
const limiteRecuperacao = limitar({ nome: 'recuperacao', janelaMs: 60 * 60_000, max: 10 });
// Evita geração/confirmação em massa de códigos de autorização no mesmo IP.
const limiteAutorizacao = limitar({ nome: 'autorizacao', janelaMs: 15 * 60_000, max: 30 });
app.use('/api/auth', (req, res, next) => {
  if (req.path === '/login' || req.path === '/admin-login' || req.path === '/render') {
    limiteLogin(req, res, next);
    return;
  }
  if (req.path === '/forgot' || req.path === '/reset') {
    limiteRecuperacao(req, res, next);
    return;
  }
  next();
});

app.use('/api/auth', authRouter);
app.use('/api/auth', renderAuthRouter);
app.use('/api', tccRouter);
app.use('/api', catalogRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/guardian-authorizations', limiteAutorizacao, guardianAuthorizationRouter);
app.use('/api/hype-find', limitar({ nome: 'hype-find', janelaMs: 60_000, max: 10 }), hypeFindRouter);
app.use('/api/meu-catalogo', limitar({ nome: 'meu-catalogo', janelaMs: 60_000, max: 60 }), meuCatalogoRouter);
app.use('/api/admin', adminRouter);
app.use('/api/admin', adminImportRouter);
app.use('/api/admin', adminCouponsRouter);
app.use('/api', siteContentRouter);
app.use('/api/admin', adminSiteContentRouter);
app.use('/api', siteConfigRouter);
app.use('/api/admin', adminSiteConfigRouter);
app.use('/api/admin', adminCategoriesRouter);
app.use('/api', bannersRouter);
app.use('/api/admin', adminBannersRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.use('/uploads', express.static(uploadsDir));
app.use(express.static(frontendDir));

app.get('*', (_req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Erro não tratado:', error);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

try {
  await checkConnection();
  console.log('✅ MySQL conectado');
  try {
    await garantirSchemaCatalogo();
    console.log('✅ Schema de catálogo verificado');
  } catch (error) {
    console.error('⚠️ Não foi possível aplicar o schema aditivo do catálogo:', error);
  }
  app.listen(port, () => {
    const urlPublica = process.env.RENDER_EXTERNAL_URL || config.corsOrigins[0];
    console.log(urlPublica ? `🚀 HYPE STYLE rodando em ${urlPublica}` : `🚀 HYPE STYLE rodando na porta ${port}`);
  });
} catch (error) {
  console.error('❌ Não foi possível conectar ao MySQL:', error);
  process.exit(1);
}
