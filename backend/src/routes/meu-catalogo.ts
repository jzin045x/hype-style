import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

export const meuCatalogoRouter = Router();
meuCatalogoRouter.use(requireAuth);

interface CatalogoRow extends RowDataPacket {
  id: number;
  user_id: number;
  name: string;
  color: string | null;
  is_default: number;
  created_at: string;
  updated_at: string;
  itens_count?: number | string;
}

interface ItemRow extends RowDataPacket {
  id: number;
  user_id: number;
  catalog_id: number;
  search_id: number | null;
  product_id: number | null;
  item_type: string;
  title: string;
  image_url: string | null;
  price: number | string | null;
  currency: string;
  store_name: string | null;
  product_url: string | null;
  availability: string | null;
  similarity: number | string | null;
  metadata_json: string | null;
  is_favorite: number;
  created_at: string;
  updated_at: string;
}

function tabelaAusente(err: unknown): boolean {
  const msg = String((err as any)?.message ?? err ?? '');
  return /doesn't exist|ER_NO_SUCH_TABLE|Unknown table/i.test(msg);
}

function indisponivel(res: any) {
  return res.status(503).json({
    error: 'Meu Catálogo ainda não está disponível neste ambiente. Aplique a migração HYPE FIND v2 (db:hype-find:v2) em um ambiente autorizado.',
    code: 'MEU_CATALOGO_MIGRATION_REQUIRED',
  });
}

const criarCatalogoSchema = z.object({
  name: z.string().trim().min(1).max(80),
  color: z.string().trim().max(24).optional().nullable(),
});

const salvarItemSchema = z.object({
  catalogId: z.number().int().positive().optional(),
  searchId: z.number().int().positive().optional().nullable(),
  productId: z.number().int().positive().optional().nullable(),
  itemType: z.enum(['produto_interno', 'resultado_externo', 'foto_pesquisa', 'referencia_ilustrativa']).default('produto_interno'),
  title: z.string().trim().min(1).max(160),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  price: z.number().nonnegative().optional().nullable(),
  currency: z.string().trim().max(3).optional().default('BRL'),
  storeName: z.string().trim().max(120).optional().nullable(),
  productUrl: z.string().trim().max(700).optional().nullable(),
  availability: z.string().trim().max(40).optional().nullable(),
  similarity: z.number().min(0).max(100).optional().nullable(),
  metadata: z.record(z.any()).optional().nullable(),
  isFavorite: z.boolean().optional(),
});

async function garantirCatalogoPadrao(userId: number): Promise<number> {
  const existentes = await query<CatalogoRow[]>(
    'SELECT id, is_default FROM hype_find_catalogs WHERE user_id = :userId ORDER BY is_default DESC, id ASC LIMIT 1',
    { userId },
  );
  if (existentes[0]) return Number(existentes[0].id);
  const ins = await query<ResultSetHeader>(
    'INSERT INTO hype_find_catalogs (user_id, name, is_default) VALUES (:userId, :name, 1)',
    { userId, name: 'Meus achados' },
  );
  return Number(ins.insertId);
}

meuCatalogoRouter.get('/catalogs', async (req, res) => {
  try {
    const userId = req.user!.id;
    await garantirCatalogoPadrao(userId);
    const rows = await query<CatalogoRow[]>(
      `SELECT c.*, (SELECT COUNT(*) FROM hype_find_saved_items i WHERE i.catalog_id = c.id AND i.user_id = c.user_id) AS itens_count
       FROM hype_find_catalogs c WHERE c.user_id = :userId ORDER BY c.is_default DESC, c.updated_at DESC`,
      { userId },
    );
    res.json(rows.map((c) => ({
      id: Number(c.id), name: c.name, color: c.color, isDefault: Boolean(c.is_default),
      itemsCount: Number(c.itens_count ?? 0), createdAt: c.created_at, updatedAt: c.updated_at,
    })));
  } catch (err) {
    if (tabelaAusente(err)) return indisponivel(res);
    console.error('Meu Catálogo listar:', err);
    res.status(500).json({ error: 'Não foi possível carregar seus catálogos.' });
  }
});

meuCatalogoRouter.post('/catalogs', async (req, res) => {
  try {
    const userId = req.user!.id;
    const data = criarCatalogoSchema.parse(req.body);
    const ins = await query<ResultSetHeader>(
      'INSERT INTO hype_find_catalogs (user_id, name, color, is_default) VALUES (:userId, :name, :color, 0)',
      { userId, name: data.name, color: data.color ?? null },
    );
    res.status(201).json({ id: Number(ins.insertId), name: data.name, color: data.color ?? null, isDefault: false, itemsCount: 0 });
  } catch (err: any) {
    if (tabelaAusente(err)) return indisponivel(res);
    if (err?.name === 'ZodError') return res.status(400).json({ error: err.issues?.[0]?.message ?? 'Dados inválidos.' });
    if (err?.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Você já tem um catálogo com esse nome.' });
    console.error('Meu Catálogo criar:', err);
    res.status(500).json({ error: 'Não foi possível criar o catálogo.' });
  }
});

meuCatalogoRouter.patch('/catalogs/:id', async (req, res) => {
  try {
    const userId = req.user!.id;
    const id = Number(req.params.id);
    const data = criarCatalogoSchema.partial().parse(req.body);
    const [own] = await query<CatalogoRow[]>('SELECT id FROM hype_find_catalogs WHERE id=:id AND user_id=:userId LIMIT 1', { id, userId });
    if (!own) return res.status(404).json({ error: 'Catálogo não encontrado.' });
    if (data.name !== undefined) await query('UPDATE hype_find_catalogs SET name=:name WHERE id=:id AND user_id=:userId', { id, userId, name: data.name });
    if (data.color !== undefined) await query('UPDATE hype_find_catalogs SET color=:color WHERE id=:id AND user_id=:userId', { id, userId, color: data.color ?? null });
    res.json({ ok: true });
  } catch (err: any) {
    if (tabelaAusente(err)) return indisponivel(res);
    if (err?.name === 'ZodError') return res.status(400).json({ error: err.issues?.[0]?.message ?? 'Dados inválidos.' });
    console.error('Meu Catálogo atualizar:', err);
    res.status(500).json({ error: 'Não foi possível atualizar o catálogo.' });
  }
});

meuCatalogoRouter.delete('/catalogs/:id', async (req, res) => {
  try {
    const userId = req.user!.id;
    const id = Number(req.params.id);
    const [own] = await query<CatalogoRow[]>('SELECT id, is_default FROM hype_find_catalogs WHERE id=:id AND user_id=:userId LIMIT 1', { id, userId });
    if (!own) return res.status(404).json({ error: 'Catálogo não encontrado.' });
    if (Number(own.is_default) === 1) return res.status(400).json({ error: 'O catálogo padrão não pode ser excluído.' });
    await query('DELETE FROM hype_find_saved_items WHERE catalog_id=:id AND user_id=:userId', { id, userId });
    await query('DELETE FROM hype_find_catalogs WHERE id=:id AND user_id=:userId', { id, userId });
    res.json({ ok: true });
  } catch (err) {
    if (tabelaAusente(err)) return indisponivel(res);
    console.error('Meu Catálogo excluir:', err);
    res.status(500).json({ error: 'Não foi possível excluir o catálogo.' });
  }
});

meuCatalogoRouter.get('/items', async (req, res) => {
  try {
    const userId = req.user!.id;
    await garantirCatalogoPadrao(userId);
    const catalogId = req.query.catalogId ? Number(req.query.catalogId) : null;
    const favorite = req.query.favorite === '1' || req.query.favorite === 'true';
    const where = ['i.user_id = :userId'];
    const params: Record<string, any> = { userId };
    if (catalogId) { where.push('i.catalog_id = :catalogId'); params.catalogId = catalogId; }
    if (favorite) where.push('i.is_favorite = 1');
    const rows = await query<ItemRow[]>(
      `SELECT i.* FROM hype_find_saved_items i WHERE ${where.join(' AND ')} ORDER BY i.is_favorite DESC, i.updated_at DESC LIMIT 200`,
      params,
    );
    res.json(rows.map((i) => ({
      id: Number(i.id), catalogId: Number(i.catalog_id), searchId: i.search_id ? Number(i.search_id) : null,
      productId: i.product_id ? Number(i.product_id) : null, itemType: i.item_type, title: i.title,
      imageUrl: i.image_url, price: i.price === null ? null : Number(i.price), currency: i.currency,
      storeName: i.store_name, productUrl: i.product_url, availability: i.availability,
      similarity: i.similarity === null ? null : Number(i.similarity),
      metadata: i.metadata_json ? safeJson(i.metadata_json) : null,
      isFavorite: Boolean(i.is_favorite), createdAt: i.created_at, updatedAt: i.updated_at,
    })));
  } catch (err) {
    if (tabelaAusente(err)) return indisponivel(res);
    console.error('Meu Catálogo itens:', err);
    res.status(500).json({ error: 'Não foi possível carregar os itens.' });
  }
});

function safeJson(text: string) {
  try { return JSON.parse(text); } catch { return null; }
}

meuCatalogoRouter.post('/items', async (req, res) => {
  try {
    const userId = req.user!.id;
    const data = salvarItemSchema.parse(req.body);
    const catalogId = data.catalogId ?? await garantirCatalogoPadrao(userId);
    const [own] = await query<CatalogoRow[]>('SELECT id FROM hype_find_catalogs WHERE id=:id AND user_id=:userId LIMIT 1', { id: catalogId, userId });
    if (!own) return res.status(404).json({ error: 'Catálogo não encontrado.' });
    if (data.productId) {
      const [p] = await query<RowDataPacket[]>('SELECT id FROM products WHERE id=:id LIMIT 1', { id: data.productId });
      if (!p) return res.status(400).json({ error: 'Produto interno não encontrado.' });
    }
    const ins = await query<ResultSetHeader>(
      `INSERT INTO hype_find_saved_items
        (user_id, catalog_id, search_id, product_id, item_type, title, image_url, price, currency, store_name, product_url, availability, similarity, metadata_json, is_favorite)
       VALUES (:userId,:catalogId,:searchId,:productId,:itemType,:title,:imageUrl,:price,:currency,:storeName,:productUrl,:availability,:similarity,:metadataJson,:isFavorite)`,
      {
        userId, catalogId, searchId: data.searchId ?? null, productId: data.productId ?? null,
        itemType: data.itemType, title: data.title, imageUrl: data.imageUrl ?? null,
        price: data.price ?? null, currency: (data.currency || 'BRL').toUpperCase().slice(0, 3),
        storeName: data.storeName ?? null, productUrl: data.productUrl ?? null,
        availability: data.availability ?? null, similarity: data.similarity ?? null,
        metadataJson: data.metadata ? JSON.stringify(data.metadata) : null,
        isFavorite: data.isFavorite ? 1 : 0,
      },
    );
    res.status(201).json({ id: Number(ins.insertId), ok: true });
  } catch (err: any) {
    if (tabelaAusente(err)) return indisponivel(res);
    if (err?.name === 'ZodError') return res.status(400).json({ error: err.issues?.[0]?.message ?? 'Dados inválidos.' });
    console.error('Meu Catálogo salvar item:', err);
    res.status(500).json({ error: 'Não foi possível salvar o item.' });
  }
});

meuCatalogoRouter.patch('/items/:id', async (req, res) => {
  try {
    const userId = req.user!.id;
    const id = Number(req.params.id);
    const body = z.object({
      isFavorite: z.boolean().optional(),
      catalogId: z.number().int().positive().optional(),
    }).parse(req.body);
    const [own] = await query<ItemRow[]>('SELECT id, catalog_id FROM hype_find_saved_items WHERE id=:id AND user_id=:userId LIMIT 1', { id, userId });
    if (!own) return res.status(404).json({ error: 'Item não encontrado.' });
    if (body.catalogId !== undefined) {
      const [c] = await query<CatalogoRow[]>('SELECT id FROM hype_find_catalogs WHERE id=:id AND user_id=:userId LIMIT 1', { id: body.catalogId, userId });
      if (!c) return res.status(404).json({ error: 'Catálogo de destino não encontrado.' });
      await query('UPDATE hype_find_saved_items SET catalog_id=:catalogId WHERE id=:id AND user_id=:userId', { catalogId: body.catalogId, id, userId });
    }
    if (body.isFavorite !== undefined) {
      await query('UPDATE hype_find_saved_items SET is_favorite=:fav WHERE id=:id AND user_id=:userId', { fav: body.isFavorite ? 1 : 0, id, userId });
    }
    res.json({ ok: true });
  } catch (err: any) {
    if (tabelaAusente(err)) return indisponivel(res);
    if (err?.name === 'ZodError') return res.status(400).json({ error: err.issues?.[0]?.message ?? 'Dados inválidos.' });
    console.error('Meu Catálogo atualizar item:', err);
    res.status(500).json({ error: 'Não foi possível atualizar o item.' });
  }
});

meuCatalogoRouter.delete('/items/:id', async (req, res) => {
  try {
    const userId = req.user!.id;
    const id = Number(req.params.id);
    const [own] = await query<ItemRow[]>('SELECT id FROM hype_find_saved_items WHERE id=:id AND user_id=:userId LIMIT 1', { id, userId });
    if (!own) return res.status(404).json({ error: 'Item não encontrado.' });
    await query('DELETE FROM hype_find_saved_items WHERE id=:id AND user_id=:userId', { id, userId });
    res.json({ ok: true });
  } catch (err) {
    if (tabelaAusente(err)) return indisponivel(res);
    console.error('Meu Catálogo excluir item:', err);
    res.status(500).json({ error: 'Não foi possível excluir o item.' });
  }
});