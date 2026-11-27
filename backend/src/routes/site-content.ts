import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { removeSiteImage, safeExtension, saveSiteImage } from '../uploads.js';

/** Textos e logos que o admin customiza. A loja lê a versão pública sem token. */
export const siteContentRouter = Router();
export const adminSiteContentRouter = Router();
adminSiteContentRouter.use(requireAdmin);

const SLOTS_BASE = ['categorias-lobo', 'marcas-lobo', 'logo'] as const;
type Slot = string;

/**
 * As chaves usadas pelo site são camelCase (home.heroEyebrow,
 * equipe.hypeFindTitulo). Aceitar maiúsculas é necessário para o que o admin
 * salva aparecer na loja; caracteres especiais continuam proibidos.
 */
export function chaveTextoValida(chave: string): boolean {
  return /^[A-Za-z0-9_.-]{1,80}$/.test(chave);
}

/** Slots de imagem podem ser os base ou customizados livremente pelo admin. */
export function slotValido(slot: string): boolean {
  return /^[a-z0-9][a-z0-9_.-]{0,59}$/i.test(slot);
}

interface TextRow {
  content_key: string;
  value: string;
}

interface AssetRow {
  slot: Slot;
  image_url: string | null;
  pos_x: number;
  pos_y: number;
  width_pct: number;
  positioned: number;
  visible: number;
}

function publicAsset(linha: AssetRow) {
  return {
    slot: linha.slot,
    imageUrl: linha.image_url ?? '',
    posX: Number(linha.pos_x),
    posY: Number(linha.pos_y),
    widthPct: Number(linha.width_pct),
    positioned: Boolean(linha.positioned),
    visible: Boolean(linha.visible),
  };
}

siteContentRouter.get('/content', async (_req, res) => {
  try {
    const [textos, ativos] = await Promise.all([
      query<TextRow[]>('SELECT content_key, value FROM site_content'),
      query<AssetRow[]>('SELECT slot, image_url, pos_x, pos_y, width_pct, positioned, visible FROM site_assets'),
    ]);
    const mapa: Record<string, string> = {};
    textos.forEach((linha) => { mapa[linha.content_key] = linha.value; });
    res.json({ texts: mapa, assets: ativos.map(publicAsset) });
  } catch (error) {
    console.error('Erro ao ler conteúdo do site:', error);
    res.status(500).json({ error: 'Não foi possível carregar o conteúdo.' });
  }
});

const textosSchema = z.object({
  texts: z.record(z.string(), z.string().max(4000)),
});

adminSiteContentRouter.put('/content', async (req, res) => {
  try {
    const dados = textosSchema.parse(req.body);
    const entradas = Object.entries(dados.texts);
    if (entradas.length > 300) {
      res.status(400).json({ error: 'Limite de 300 textos por salvamento.' });
      return;
    }
    for (const [chave, valor] of entradas) {
      if (!chaveTextoValida(chave)) {
        res.status(400).json({ error: `Chave de texto inválida: ${chave}` });
        return;
      }
      await query(
        `INSERT INTO site_content (content_key, value) VALUES (:chave, :valor)
         ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = CURRENT_TIMESTAMP`,
        { chave, valor },
      );
    }
    res.json({ ok: true, total: entradas.length });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Textos inválidos.' });
      return;
    }
    console.error('Erro ao salvar textos:', error);
    res.status(500).json({ error: 'Não foi possível salvar os textos.' });
  }
});

const posicaoSchema = z.object({
  slot: z.string().min(1).max(60).refine(slotValido, 'Slot inválido.'),
  posX: z.number().min(0).max(100),
  posY: z.number().min(0).max(100),
  widthPct: z.number().min(10).max(100),
});

/** Salva a nova posição (em %) depois do arraste no painel. */
adminSiteContentRouter.put('/content/assets/positions', async (req, res) => {
  try {
    const dados = z.object({ assets: z.array(posicaoSchema).max(120) }).parse(req.body);
    for (const ativo of dados.assets) {
      await query(
        `INSERT INTO site_assets (slot, image_url, pos_x, pos_y, width_pct, positioned, visible)
         VALUES (:slot, NULL, :posX, :posY, :widthPct, 1, 1)
         ON DUPLICATE KEY UPDATE pos_x = VALUES(pos_x), pos_y = VALUES(pos_y),
           width_pct = VALUES(width_pct), positioned = 1, updated_at = CURRENT_TIMESTAMP`,
        ativo,
      );
    }
    const linhas = await query<AssetRow[]>('SELECT slot, image_url, pos_x, pos_y, width_pct, positioned, visible FROM site_assets');
    res.json({ assets: linhas.map(publicAsset) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Posição inválida.' });
      return;
    }
    console.error('Erro ao salvar posições:', error);
    res.status(500).json({ error: 'Não foi possível salvar a posição.' });
  }
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
});

/** Troca a imagem de um slot (logo ou lobo das seções). */
adminSiteContentRouter.post('/content/assets', upload.single('file'), async (req, res) => {
  try {
    const dados = posicaoSchema.parse({
      slot: req.body?.slot,
      posX: Number(req.body?.posX ?? 50),
      posY: Number(req.body?.posY ?? 50),
      widthPct: Number(req.body?.widthPct ?? 40),
    });
    const arquivo = req.file;
    if (!arquivo || !safeExtension(arquivo.originalname)) {
      res.status(400).json({ error: 'Envie uma imagem PNG, JPG, WebP ou GIF.' });
      return;
    }
    const imageUrl = await saveSiteImage(arquivo.originalname, arquivo.buffer);
    await query(
      `INSERT INTO site_assets (slot, image_url, pos_x, pos_y, width_pct, positioned, visible)
       VALUES (:slot, :imageUrl, :posX, :posY, :widthPct, :positioned, 1)
       ON DUPLICATE KEY UPDATE image_url = VALUES(image_url), updated_at = CURRENT_TIMESTAMP`,
      {
        slot: dados.slot,
        imageUrl,
        posX: dados.posX,
        posY: dados.posY,
        widthPct: dados.widthPct,
        positioned: 0,
      },
    );
    const [linha] = await query<AssetRow[]>(
      'SELECT slot, image_url, pos_x, pos_y, width_pct, positioned, visible FROM site_assets WHERE slot = :slot',
      { slot: dados.slot },
    );
    res.status(201).json({ asset: publicAsset(linha) });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Slot inválido.' });
      return;
    }
    console.error('Erro ao enviar logo:', error);
    res.status(500).json({ error: 'Não foi possível salvar a imagem.' });
  }
});

/** Volta a usar a imagem original do projeto para um slot. */
adminSiteContentRouter.delete('/content/assets/:slot', async (req, res) => {
  try {
    const slot = String(req.params.slot || '');
    if (!slotValido(slot)) {
      res.status(400).json({ error: 'Slot inválido.' });
      return;
    }
    const [atual] = await query<AssetRow[]>('SELECT image_url FROM site_assets WHERE slot = :slot', { slot });
    if (atual?.image_url) await removeSiteImage(atual.image_url);
    await query('DELETE FROM site_assets WHERE slot = :slot', { slot });
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao restaurar imagem:', error);
    res.status(500).json({ error: 'Não foi possível restaurar a imagem.' });
  }
});

/** Remove um texto customizado (chave livre criada pelo admin). */
adminSiteContentRouter.delete('/content/texts/:key', async (req, res) => {
  try {
    const chave = String(req.params.key || '');
    if (!chaveTextoValida(chave)) {
      res.status(400).json({ error: 'Chave de texto inválida.' });
      return;
    }
    await query('DELETE FROM site_content WHERE content_key = :chave', { chave });
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao remover texto:', error);
    res.status(500).json({ error: 'Não foi possível remover o texto.' });
  }
});
