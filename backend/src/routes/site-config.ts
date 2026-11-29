import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { saveSiteImage } from '../uploads.js';

export const siteConfigRouter = Router();
export const adminSiteConfigRouter = Router();
adminSiteConfigRouter.use(requireAdmin);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const KEY = 'main';

export type SiteConfig = Record<string, unknown>;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  store: {
    name: 'HYPE STYLE',
    slogan: 'Streetwear com atitude. Feito para quem não segue a multidão.',
    email: '',
    phone: '',
    whatsapp: '',
    address: '',
    city: '',
    cnpj: '',
  },
  appearance: {
    accent: '#2563EB',
    accentLight: '#3B82F6',
    bg: '#000000',
    surface: '#151A24',
    surface2: '#1B2230',
    line: '#263044',
    fontBody: '',
    fontHeading: '',
    radius: 14,
  },
  social: {
    instagram: '/redes/instagram',
    whatsapp: '/redes/whatsapp',
    tiktok: '/redes/tiktok',
  },
  seo: {
    title: 'HYPE STYLE | Streetwear com atitude',
    description: 'Streetwear com atitude. Feito para quem não segue a multidão.',
    keywords: 'streetwear, moda urbana, hype style',
  },
  features: {
    hypeFind: true,
    wishlist: true,
    cart: true,
    login: true,
    orders: true,
    tracking: true,
    coupons: true,
    promotions: true,
  },
  homeSections: [
    { id: 'hero', label: 'Hero', enabled: true, content: { eyebrow: 'STREETWEAR · COLEÇÃO ATUAL', title: 'VISTA A SUA', highlight: 'ATITUDE.', text: 'Peças urbanas, conforto premium e personalidade para quem não segue tendência — cria.', ctaLabel: 'Ver coleção', ctaTo: '/catalogo', cta2Label: 'Nossas categorias', cta2To: '/catalogo', bgImage: '/logos/hype-wolf-fundo.png' } },
    { id: 'banner', label: 'Banner lançamento', enabled: true, content: { eyebrow: 'LANÇAMENTO', title: 'DROP', highlight: 'EXCLUSIVO', text: 'Novas peças com a atitude HYPE STYLE.', ctaLabel: 'CONFERIR AGORA', ctaTo: '/novidades', image: '', bgImage: '', signature: 'HYPE STYLE', accentColor: '#0066FF', neonColor: '#00BFFF', bgColor: '#030712', glow: true, glowIntensity: 60, height: 420, imageWidth: 420, imagePosition: 'right', textAlign: 'left', animations: true, showSignature: true } },
    { id: 'categorias', label: 'Categorias', enabled: true, content: { title: 'CATEGORIAS', bgImage: '/images/categorias-bg.png', overlay: 0, showWolf: false, items: [
      { nome: 'Acessórios', slug: 'acessorios', icone: '/icons/acessorios.svg', visible: true },
      { nome: 'Bermudas', slug: 'bermudas', icone: '/icons/bermudas.svg', visible: true },
      { nome: 'Calças', slug: 'calcas', icone: '/icons/calcas.svg', visible: true },
      { nome: 'Camisetas', slug: 'camisetas', icone: '/icons/camisetas.svg', visible: true },
      { nome: 'Conjuntos', slug: 'conjuntos', icone: '/icons/conjuntos.svg', visible: true },
      { nome: 'Moletons', slug: 'moletons', icone: '/icons/moletons.svg', visible: true },
      { nome: 'Jaquetas', slug: 'jaquetas', icone: '/icons/jaquetas.svg', visible: true },
      { nome: 'Tênis', slug: 'tenis', icone: '/icons/tenis.svg', visible: true },
      { nome: 'Importados', slug: 'importados', icone: '/icons/importados.svg', visible: true },
    ] } },
    { id: 'marcas', label: 'Marcas', enabled: true, content: {} },
    { id: 'original', label: 'Bloco original', enabled: true, content: { eyebrow: 'ORIGINAL HYPE — STREETWEAR', title: 'NÃO SIGA TENDÊNCIAS.', highlight: 'CRIE SUA IDENTIDADE.', text: 'Vista sua personalidade. Cada peça representa atitude, autenticidade e originalidade.', ctaLabel: 'CONHEÇA A COLEÇÃO', ctaTo: '/catalogo', image: '', bgImage: '', signature: 'ORIGINAL HYPE — SEJA ORIGINAL.', accentColor: '#0066FF', neonColor: '#00D4FF', bgColor: '#050A14', glow: true, glowIntensity: 70, height: 560, imageWidth: 760, imagePosition: 'right', textAlign: 'left', animations: true, showSignature: true } },
    { id: 'hypefind', label: 'HYPE FIND', enabled: true, content: { eyebrow: 'HYPE FIND', title: 'ENCONTRE SEU ESTILO', text: 'Busque por termo, cor ou referência visual. Resultados do catálogo HYPE STYLE.', ctaLabel: 'Abrir HYPE FIND', ctaTo: '/hype-find' } },
    { id: 'destaques', label: 'Destaques', enabled: true, content: { eyebrow: 'DESTAQUES', title: 'MAIS PROCURADOS', text: 'Peças selecionadas com a identidade HYPE STYLE.' } },
  ],
  customPages: [] as Array<{ id: string; title: string; slug: string; enabled: boolean; blocks: Array<{ id: string; type: string; title: string; text: string; image: string; ctaLabel: string; ctaTo: string }> }>,
  announcementBar: { enabled: false, text: '', link: '', bg: '#2563EB', color: '#FFFFFF' },
  header: { showSearch: true, showThemeSwitcher: true, showAccessibility: true },
  footer: { showSocial: true, bottomText: '' },
  navigation: {
    header: [
      { id: 'home', label: 'Início', to: '/', visible: true },
      { id: 'novidades', label: 'Novidades', to: '/novidades', visible: true },
      { id: 'vestuario', label: 'Vestuário', to: '/vestuario', visible: true },
      { id: 'acessorios', label: 'Acessórios', to: '/acessorios', visible: true },
      { id: 'hypefind', label: 'HYPE FIND', to: '/hype-find', visible: true },
      { id: 'catalogo', label: 'Catálogo', to: '/catalogo', visible: true },
      { id: 'pedidos', label: 'Pedidos', to: '/pedidos', visible: true },
    ],
    footerNav: [
      { id: 'inicio', label: 'Início', to: '/', visible: true },
      { id: 'catalogo', label: 'Catálogo', to: '/catalogo', visible: true },
      { id: 'novidades', label: 'Novidades', to: '/novidades', visible: true },
      { id: 'carrinho', label: 'Carrinho', to: '/carrinho', visible: true },
    ],
    footerAccount: [
      { id: 'entrar', label: 'Entrar', to: '/login', visible: true },
      { id: 'cadastrar', label: 'Cadastrar', to: '/cadastro', visible: true },
      { id: 'perfil', label: 'Meu perfil', to: '/perfil', visible: true },
      { id: 'favoritos', label: 'Favoritos', to: '/favoritos', visible: true },
      { id: 'pedidos', label: 'Meus pedidos', to: '/pedidos', visible: true },
    ],
  },
};

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge(base: unknown, override: unknown): unknown {
  if (Array.isArray(base)) return Array.isArray(override) ? override : base;
  if (isObj(base)) {
    const out: Record<string, unknown> = { ...base };
    if (isObj(override)) {
      for (const [k, v] of Object.entries(override)) out[k] = deepMerge(base[k], v);
    }
    return out;
  }
  return override === undefined ? base : override;
}

function parseJson(raw: unknown): SiteConfig | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try { const v = JSON.parse(raw); return isObj(v) ? v : null; } catch { return null; }
}

let schemaPromise: Promise<void> | null = null;

async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await query(`CREATE TABLE IF NOT EXISTS site_config (
        config_key VARCHAR(60) NOT NULL,
        draft_json LONGTEXT NULL,
        published_json LONGTEXT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        published_at TIMESTAMP NULL,
        PRIMARY KEY (config_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await query(`CREATE TABLE IF NOT EXISTS site_config_history (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        config_key VARCHAR(60) NOT NULL,
        snapshot_json LONGTEXT NOT NULL,
        action VARCHAR(30) NOT NULL DEFAULT 'save',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_cfg_hist_key (config_key, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    })().catch((error) => { schemaPromise = null; throw error; });
  }
  await schemaPromise;
}

type ConfigRow = { config_key: string; draft_json: string | null; published_json: string | null; updated_at: string; published_at: string | null };

async function selectRow(): Promise<ConfigRow | null> {
  const rows = await query<ConfigRow[]>(
    'SELECT config_key, draft_json, published_json, updated_at, published_at FROM site_config WHERE config_key = :key',
    { key: KEY },
  );
  return rows[0] ?? null;
}

async function getRow(): Promise<ConfigRow | null> {
  await ensureSchema();
  try {
    return await selectRow();
  } catch (error) {
    if ((error as { code?: string }).code !== 'ER_NO_SUCH_TABLE') throw error;
    schemaPromise = null;
    await ensureSchema();
    return selectRow();
  }
}

function normalizeBannerContent(content: any) {
  const c = isObj(content) ? { ...(content as Record<string, unknown>) } : {};
  const title = String(c.title ?? '');
  if (c.highlight === undefined && /drops*exclusivo/i.test(title)) { c.title = 'DROP'; c.highlight = 'EXCLUSIVO'; }
  if (c.highlight === undefined && /exclusivo/i.test(title) && !/drop/i.test(title)) { c.highlight = 'EXCLUSIVO'; }
  if (!c.ctaLabel || c.ctaLabel === 'Comprar agora') c.ctaLabel = 'CONFERIR AGORA';
  if (c.signature === undefined) c.signature = 'HYPE STYLE';
  if (c.accentColor === undefined) c.accentColor = '#0066FF';
  if (c.neonColor === undefined) c.neonColor = '#00BFFF';
  if (c.bgColor === undefined) c.bgColor = '#030712';
  if (c.glow === undefined) c.glow = true;
  if (c.glowIntensity === undefined) c.glowIntensity = 60;
  if (c.height === undefined) c.height = 420;
  if (c.imageWidth === undefined) c.imageWidth = 420;
  if (c.imagePosition === undefined) c.imagePosition = 'right';
  if (c.textAlign === undefined) c.textAlign = 'left';
  if (c.animations === undefined) c.animations = true;
  if (c.showSignature === undefined) c.showSignature = true;
  if (c.bgImage === undefined) c.bgImage = '';
  return c;
}

function normalizeOriginalContent(content: any) {
  const c = isObj(content) ? { ...(content as Record<string, unknown>) } : {};
  const title = String(c.title ?? '');
  const highlight = String(c.highlight ?? '');
  const eyebrow = String(c.eyebrow ?? '');
  const text = String(c.text ?? '');
  const sig = String(c.signature ?? '');
  const oldDefault = (eyebrow === 'ORIGINAL HYPE' || !eyebrow) && (title === 'IDENTIDADE' || /identidade\s*pr[oó]pria/i.test(title)) && (highlight === 'PRÓPRIA' || !c.highlight) && (!text || text === 'Cada peça carrega atitude e autenticidade.');
  if (oldDefault) {
    c.eyebrow = 'ORIGINAL HYPE — STREETWEAR';
    c.title = 'NÃO SIGA TENDÊNCIAS.';
    c.highlight = 'CRIE SUA IDENTIDADE.';
    c.text = 'Vista sua personalidade. Cada peça representa atitude, autenticidade e originalidade.';
    if (!c.ctaLabel || c.ctaLabel === 'Conhecer a coleção' || c.ctaLabel === 'CONHEÇA A COLEÇÃO') c.ctaLabel = 'CONHEÇA A COLEÇÃO';
    if (!sig || sig === 'HYPE STYLE') c.signature = 'ORIGINAL HYPE — SEJA ORIGINAL.';
    if (c.neonColor === undefined || c.neonColor === '#00BFFF') c.neonColor = '#00D4FF';
    if (c.bgColor === undefined || c.bgColor === '#030712') c.bgColor = '#050A14';
    if (c.glowIntensity === undefined || Number(c.glowIntensity) === 65) c.glowIntensity = 70;
    if (c.height === undefined || Number(c.height) === 460) c.height = 560;
    if (c.imageWidth === undefined || Number(c.imageWidth) === 520) c.imageWidth = 760;
  }
  if (!c.ctaLabel || c.ctaLabel === 'Conhecer a coleção') c.ctaLabel = 'CONHEÇA A COLEÇÃO';
  if (c.eyebrow === undefined) c.eyebrow = 'ORIGINAL HYPE — STREETWEAR';
  if (c.title === undefined) c.title = 'NÃO SIGA TENDÊNCIAS.';
  if (c.highlight === undefined) c.highlight = 'CRIE SUA IDENTIDADE.';
  if (c.text === undefined) c.text = 'Vista sua personalidade. Cada peça representa atitude, autenticidade e originalidade.';
  if (c.signature === undefined) c.signature = 'ORIGINAL HYPE — SEJA ORIGINAL.';
  if (c.accentColor === undefined) c.accentColor = '#0066FF';
  if (c.neonColor === undefined) c.neonColor = '#00D4FF';
  if (c.bgColor === undefined) c.bgColor = '#050A14';
  if (c.glow === undefined) c.glow = true;
  if (c.glowIntensity === undefined) c.glowIntensity = 70;
  if (c.height === undefined) c.height = 560;
  if (c.imageWidth === undefined) c.imageWidth = 760;
  if (c.imagePosition === undefined) c.imagePosition = 'right';
  if (c.textAlign === undefined) c.textAlign = 'left';
  if (c.animations === undefined) c.animations = true;
  if (c.showSignature === undefined) c.showSignature = true;
  if (c.bgImage === undefined) c.bgImage = '';
  return c;
}

function mergedConfig(raw: SiteConfig | null): SiteConfig {
  const merged = deepMerge(DEFAULT_SITE_CONFIG, raw ?? {}) as SiteConfig;
  if (Array.isArray((merged as any).homeSections)) {
    (merged as any).homeSections = (merged as any).homeSections.map((sec: any) => {
      if (sec?.id === 'banner') return { ...sec, content: normalizeBannerContent(sec.content) };
      if (sec?.id === 'original') return { ...sec, content: normalizeOriginalContent(sec.content) };
      return sec;
    });
  }
  return merged;
}

siteConfigRouter.get('/site-config', async (_req, res) => {
  try {
    const row = await getRow();
    const published = mergedConfig(parseJson(row?.published_json));
    res.json({ config: published, updatedAt: row?.updated_at ?? null, publishedAt: row?.published_at ?? null });
  } catch (error) {
    console.error('Erro ao ler site-config:', error);
    res.status(500).json({ error: 'Não foi possível carregar configurações.' });
  }
});

adminSiteConfigRouter.get('/site-config', async (_req, res) => {
  try {
    const row = await getRow();
    const draft = mergedConfig(parseJson(row?.draft_json) ?? parseJson(row?.published_json));
    const published = mergedConfig(parseJson(row?.published_json));
    const history = await query<Array<{ id: number; action: string; created_at: string }>>(
      'SELECT id, action, created_at FROM site_config_history WHERE config_key = :key ORDER BY id DESC LIMIT 20',
      { key: KEY },
    );
    res.json({ draft, published, updatedAt: row?.updated_at ?? null, publishedAt: row?.published_at ?? null, history });
  } catch (error) {
    console.error('Erro ao ler admin site-config:', error);
    res.status(500).json({ error: 'Não foi possível carregar configurações.' });
  }
});

const saveSchema = z.object({ config: z.record(z.string(), z.unknown()) });

adminSiteConfigRouter.put('/site-config', async (req, res) => {
  try {
    const data = saveSchema.parse(req.body);
    const row = await getRow();
    const existing = mergedConfig(parseJson(row?.draft_json) ?? parseJson(row?.published_json));
    // Mescla sobre o estado atual (não só defaults) para payload parcial não resetar campos.
    const draft = mergedConfig(deepMerge(existing, data.config as SiteConfig) as SiteConfig);
    const json = JSON.stringify(draft);
    await query(
      `INSERT INTO site_config (config_key, draft_json) VALUES (:key, :json)
       ON DUPLICATE KEY UPDATE draft_json = VALUES(draft_json), updated_at = CURRENT_TIMESTAMP`,
      { key: KEY, json },
    );
    await query(
      'INSERT INTO site_config_history (config_key, snapshot_json, action) VALUES (:key, :json, :action)',
      { key: KEY, json, action: 'save_draft' },
    );
    res.json({ ok: true, draft });
  } catch (error) {
    if (error instanceof z.ZodError) { res.status(400).json({ error: 'Configuração inválida.' }); return; }
    console.error('Erro ao salvar site-config:', error);
    res.status(500).json({ error: 'Não foi possível salvar configurações.' });
  }
});

adminSiteConfigRouter.post('/site-config/publish', async (_req, res) => {
  try {
    const row = await getRow();
    const draft = mergedConfig(parseJson(row?.draft_json) ?? parseJson(row?.published_json));
    const json = JSON.stringify(draft);
    await query(
      `INSERT INTO site_config (config_key, draft_json, published_json, published_at)
       VALUES (:key, :json, :json, CURRENT_TIMESTAMP)
       ON DUPLICATE KEY UPDATE draft_json = VALUES(draft_json), published_json = VALUES(published_json), published_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP`,
      { key: KEY, json },
    );
    await query(
      'INSERT INTO site_config_history (config_key, snapshot_json, action) VALUES (:key, :json, :action)',
      { key: KEY, json, action: 'publish' },
    );
    res.json({ ok: true, published: draft });
  } catch (error) {
    console.error('Erro ao publicar site-config:', error);
    res.status(500).json({ error: 'Não foi possível publicar configurações.' });
  }
});

adminSiteConfigRouter.get('/site-config/history', async (_req, res) => {
  try {
    await ensureSchema();
    const rows = await query<Array<{ id: number; action: string; created_at: string; snapshot_json: string }>>(
      'SELECT id, action, created_at, snapshot_json FROM site_config_history WHERE config_key = :key ORDER BY id DESC LIMIT 20',
      { key: KEY },
    );
    res.json({ history: rows.map((r) => ({ id: r.id, action: r.action, createdAt: r.created_at, config: mergedConfig(parseJson(r.snapshot_json)) })) });
  } catch (error) {
    console.error('Erro ao ler histórico site-config:', error);
    res.status(500).json({ error: 'Não foi possível carregar histórico.' });
  }
});

adminSiteConfigRouter.post('/site-config/restore/:id', async (req, res) => {
  try {
    await ensureSchema();
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) { res.status(400).json({ error: 'ID inválido.' }); return; }
    const rows = await query<Array<{ snapshot_json: string }>>(
      'SELECT snapshot_json FROM site_config_history WHERE id = :id AND config_key = :key',
      { id, key: KEY },
    );
    const snap = parseJson(rows[0]?.snapshot_json);
    if (!snap) { res.status(404).json({ error: 'Snapshot não encontrado.' }); return; }
    const draft = mergedConfig(snap);
    const json = JSON.stringify(draft);
    await query(
      `INSERT INTO site_config (config_key, draft_json) VALUES (:key, :json)
       ON DUPLICATE KEY UPDATE draft_json = VALUES(draft_json), updated_at = CURRENT_TIMESTAMP`,
      { key: KEY, json },
    );
    await query(
      'INSERT INTO site_config_history (config_key, snapshot_json, action) VALUES (:key, :json, :action)',
      { key: KEY, json, action: 'restore' },
    );
    res.json({ ok: true, draft });
  } catch (error) {
    console.error('Erro ao restaurar site-config:', error);
    res.status(500).json({ error: 'Não foi possível restaurar.' });
  }
});

adminSiteConfigRouter.post('/site-config/upload', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) { res.status(400).json({ error: 'Arquivo ausente.' }); return; }
    const url = await saveSiteImage(file.originalname, file.buffer);
    res.json({ ok: true, url });
  } catch (error) {
    console.error('Erro no upload site-config:', error);
    res.status(500).json({ error: 'Não foi possível enviar imagem.' });
  }
});

adminSiteConfigRouter.get('/site-config/db-status', async (_req, res) => {
  try {
    const tables = ['site_config', 'site_config_history', 'site_content', 'site_assets', 'products', 'categories', 'orders', 'users', 'banners'];
    const checks = await Promise.all(tables.map(async (t) => {
      try {
        const rows = await query<Array<{ total: number }>>(`SELECT COUNT(*) AS total FROM \`${t}\``);
        return { table: t, exists: true, rows: Number(rows[0]?.total ?? 0) };
      } catch {
        return { table: t, exists: false, rows: 0 };
      }
    }));
    const cfg = await getRow();
    res.json({
      ok: true,
      database: process.env.DB_NAME || 'hype_style',
      host: process.env.DB_HOST || '127.0.0.1',
      tables: checks,
      config: { updatedAt: cfg?.updated_at ?? null, publishedAt: cfg?.published_at ?? null, hasDraft: !!cfg?.draft_json, hasPublished: !!cfg?.published_json },
    });
  } catch (error) {
    console.error('Erro no db-status:', error);
    res.status(500).json({ error: 'Não foi possível consultar status do banco.' });
  }
});
