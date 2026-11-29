import { Router } from 'express';
import { z } from 'zod';
import type { RowDataPacket } from 'mysql2';
import { pool, query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { slugify } from '../utils.js';

export const adminCategoriesRouter = Router();
adminCategoriesRouter.use(requireAdmin);

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().max(120).optional(),
});
export const categoryUpdateSchema = categoryCreateSchema.partial();
export const categoryDeleteSchema = z.object({
  targetCategoryId: z.number().int().positive().optional(),
});

type CategoryRow = RowDataPacket & { id: number; name: string; slug: string };
type CountRow = RowDataPacket & { total: number };

adminCategoriesRouter.get('/categories', async (_req, res) => {
  try {
    const categorias = await query<CategoryRow[]>('SELECT id, name, slug FROM categories ORDER BY name ASC');
    const produtos = await query<CountRow[]>(
      'SELECT category_id AS id, COUNT(*) AS total FROM products GROUP BY category_id',
    );
    const totals = new Map(produtos.map((p) => [Number(p.id), Number(p.total)]));
    res.json(categorias.map((c) => ({ ...c, productCount: totals.get(Number(c.id)) ?? 0 })));
  } catch (error) {
    console.error('Erro ao listar categorias no admin:', error);
    res.status(500).json({ error: 'Não foi possível carregar as categorias.' });
  }
});

adminCategoriesRouter.post('/categories', async (req, res) => {
  try {
    const data = categoryCreateSchema.parse(req.body);
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);
    if (!slug) {
      res.status(400).json({ error: 'Informe um nome ou slug válido.' });
      return;
    }
    const duplicado = await query<CategoryRow[]>(
      'SELECT id FROM categories WHERE slug = :slug OR name = :name LIMIT 1',
      { slug, name: data.name },
    );
    if (duplicado.length) {
      res.status(409).json({ error: 'Já existe categoria com este nome ou slug.' });
      return;
    }
    const result = await query<{ insertId: number }>(
      'INSERT INTO categories (name, slug) VALUES (:name, :slug)',
      { name: data.name, slug },
    );
    res.status(201).json({ id: result.insertId, slug, name: data.name });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao criar categoria:', error);
    res.status(500).json({ error: 'Não foi possível criar a categoria.' });
  }
});

adminCategoriesRouter.put('/categories/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = categoryUpdateSchema.parse(req.body);
    if (!Object.keys(data).length) {
      res.status(400).json({ error: 'Informe ao menos um campo para alterar.' });
      return;
    }
    const atual = await query<CategoryRow[]>('SELECT id, name, slug FROM categories WHERE id = :id LIMIT 1', { id });
    if (!atual.length) {
      res.status(404).json({ error: 'Categoria não encontrada.' });
      return;
    }
    const nome = data.name ?? atual[0].name;
    const slug = data.slug !== undefined ? slugify(data.slug) : atual[0].slug;
    if (!slug) {
      res.status(400).json({ error: 'Slug inválido.' });
      return;
    }
    const conflito = await query<CategoryRow[]>(
      'SELECT id FROM categories WHERE (slug = :slug OR name = :name) AND id <> :id LIMIT 1',
      { slug, name: nome, id },
    );
    if (conflito.length) {
      res.status(409).json({ error: 'Já existe categoria com este nome ou slug.' });
      return;
    }
    await query('UPDATE categories SET name = :name, slug = :slug WHERE id = :id', { name: nome, slug, id });
    res.json({ ok: true, id, name: nome, slug });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao editar categoria:', error);
    res.status(500).json({ error: 'Não foi possível editar a categoria.' });
  }
});

adminCategoriesRouter.delete('/categories/:id', async (req, res) => {
  const id = Number(req.params.id);
  const connection = await pool.getConnection();
  let transacao = false;
  let targetCategoryId: number | undefined;
  try {
    targetCategoryId = categoryDeleteSchema.parse(req.body ?? {}).targetCategoryId;
    await connection.beginTransaction();
    const atual = await connection.execute('SELECT id FROM categories WHERE id = :id FOR UPDATE', { id });
    const linhas = atual[0] as CategoryRow[];
    if (!linhas.length) {
      await connection.rollback();
      res.status(404).json({ error: 'Categoria não encontrada.' });
      return;
    }
    if (targetCategoryId && targetCategoryId === id) {
      await connection.rollback();
      res.status(400).json({ error: 'A categoria de destino deve ser diferente.' });
      return;
    }
    const produtos = await connection.execute('SELECT COUNT(*) AS total FROM products WHERE category_id = :id', { id });
    const totalProdutos = Number((produtos[0] as CountRow[])[0]?.total ?? 0);
    if (totalProdutos > 0 && !targetCategoryId) {
      await connection.rollback();
      res.status(409).json({ error: 'Esta categoria possui produtos. Escolha uma categoria para movê-los.' });
      return;
    }
    if (targetCategoryId) {
      const destino = await connection.execute('SELECT id FROM categories WHERE id = :id FOR UPDATE', { id: targetCategoryId });
      if (!(destino[0] as CategoryRow[]).length) {
        await connection.rollback();
        res.status(404).json({ error: 'Categoria de destino não encontrada.' });
        return;
      }
      await connection.execute('UPDATE products SET category_id = :target WHERE category_id = :id', { target: targetCategoryId, id });
    }
    const cupons = await connection.execute(
      `SELECT COUNT(*) AS total FROM coupons
       WHERE eligible_categories IS NOT NULL
         AND (JSON_CONTAINS(eligible_categories, :idNum) > 0
              OR JSON_CONTAINS(eligible_categories, JSON_QUOTE(:idStr)) > 0)`,
      { idNum: id, idStr: String(id) },
    );
    if (Number((cupons[0] as CountRow[])[0]?.total ?? 0) > 0) {
      await connection.rollback();
      res.status(409).json({ error: 'Esta categoria está vinculada a um cupom. remova o vínculo antes de excluí-la.' });
      return;
    }
    await connection.execute('DELETE FROM categories WHERE id = :id', { id });
    await connection.commit();
    transacao = true;
    res.json({ ok: true });
  } catch (error) {
    if (!transacao) await connection.rollback().catch(() => undefined);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao excluir categoria:', error);
    res.status(500).json({ error: 'Não foi possível excluir a categoria.' });
  } finally {
    connection.release();
  }
});
