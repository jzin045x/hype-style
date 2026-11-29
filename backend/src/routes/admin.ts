import { Router } from 'express';
import { z } from 'zod';
import type { RowDataPacket } from 'mysql2';
import { pool, query } from '../db.js';
import { config } from '../config.js';
import { requireAdmin } from '../middleware/auth.js';
import { slugify } from '../utils.js';
import { garantirTabelasHypeFindV2 } from '../hype-find-v2-migrate.js';
import { normalizarVariantes, variantesParaFiltros } from '../commerce-rules.js';
import type { ProductImageRow, ProductRow } from '../types.js';

const varianteSchema = z.object({
  size: z.string().trim().min(1).max(20),
  color: z.string().trim().min(1).max(40),
  stock: z.number().int().min(0).nullable().optional(),
});

let schemaHypeFindPromise: Promise<void> | null = null;
function garantirSchemaHypeFind(): Promise<void> {
  if (!schemaHypeFindPromise) {
    schemaHypeFindPromise = garantirTabelasHypeFindV2().catch((error) => {
      schemaHypeFindPromise = null;
      throw error;
    });
  }
  return schemaHypeFindPromise;
}

export const adminRouter = Router();
adminRouter.use(requireAdmin);

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  categoryId: z.number().int().positive(),
  description: z.string().trim().max(4000).default(''),
  price: z.number().min(0),
  promoPrice: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0),
  imageUrl: z.string().trim().max(255).default(''),
  badge: z.string().trim().max(40).nullable().optional(),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  active: z.boolean().default(true),
  brand: z.string().trim().max(80).nullable().optional(),
  sizes: z.string().trim().max(255).nullable().optional(),
  colors: z.string().trim().max(255).nullable().optional(),
  variants: z.array(varianteSchema).max(100).default([]),
  status: z.enum(['draft', 'published']).default('published'),
});

// Edição permite salvar rascunhos e publicar sem descrição, preço, tamanho, cor ou estoque.
const productEditSchema = z.object({
  name: z.string().trim().min(2).max(160),
  categoryId: z.number().int().positive(),
  description: z.string().trim().max(4000).default(''),
  price: z.number().min(0),
  promoPrice: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0),
  imageUrl: z.string().trim().max(255).default(''),
  badge: z.string().trim().max(40).nullable().optional(),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
  active: z.boolean().default(true),
  brand: z.string().trim().max(80).nullable().optional(),
  sizes: z.string().trim().max(255).nullable().optional(),
  colors: z.string().trim().max(255).nullable().optional(),
  variants: z.array(varianteSchema).max(100).default([]),
  status: z.enum(['draft', 'published']).optional(),
});

function prepararProduto<T extends { variants: Array<{ size: string; color: string; stock?: number | null }>; sizes?: string | null; colors?: string | null; promoPrice?: number | null }>(data: T) {
  const { variants, ...campos } = data;
  const variantes = normalizarVariantes(JSON.stringify(variants));
  const filtros = variantesParaFiltros(variantes);
  return {
    ...campos,
    promoPrice: data.promoPrice ?? null,
    variantsJson: variantes.length ? JSON.stringify(variantes) : null,
    sizes: filtros.sizes || data.sizes || null,
    colors: filtros.colors || data.colors || null,
  };
}

const statusSchema = z.object({
  status: z.enum(['pending', 'paid', 'shipped', 'delivered', 'cancelled']),
});
const roleSchema = z.object({ role: z.enum(['customer', 'admin']) });

adminRouter.get('/summary', async (_req, res) => {
  try {
    const [products] = await query<{ total: number }[]>('SELECT COUNT(*) AS total FROM products');
    const [orders] = await query<{ total: number; revenue: number }[]>(
      "SELECT COUNT(*) AS total, COALESCE(SUM(total), 0) AS revenue FROM orders WHERE status <> 'cancelled'",
    );
    const [users] = await query<{ total: number }[]>('SELECT COUNT(*) AS total FROM users');
    const [lowStock] = await query<{ total: number }[]>('SELECT COUNT(*) AS total FROM products WHERE stock <= 5');
    res.json({
      products: Number(products.total),
      orders: Number(orders.total),
      revenue: Number(orders.revenue),
      users: Number(users.total),
      lowStock: Number(lowStock.total),
    });
  } catch (error) {
    console.error('Erro no resumo:', error);
    res.status(500).json({ error: 'Não foi possível carregar o resumo.' });
  }
});

adminRouter.get('/products', async (req, res) => {
  try {
    const status = typeof req.query.status === 'string' && ['draft', 'published'].includes(req.query.status)
      ? req.query.status
      : null;
    const products = await query<ProductRow[]>(
      `SELECT p.*, c.name AS category_name FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE (:status IS NULL OR p.status = :status)
       ORDER BY p.sort_order ASC, p.id DESC`,
      { status },
    );
    const images = await query<ProductImageRow[]>(
      'SELECT id, product_id, image_url, position FROM product_images ORDER BY product_id, position',
    );
    const byProduct = new Map<number, ProductImageRow[]>();
    for (const image of images) {
      const list = byProduct.get(image.product_id) ?? [];
      list.push(image);
      byProduct.set(image.product_id, list);
    }
    res.json(products.map((product) => ({ ...product, images: byProduct.get(product.id) ?? [] })));
  } catch (error) {
    console.error('Erro ao listar produtos no admin:', error);
    res.status(500).json({ error: 'Não foi possível carregar os produtos.' });
  }
});

adminRouter.post('/products', async (req, res) => {
  try {
    const parsed = productCreateSchema.parse(req.body);
    const data = prepararProduto(parsed);
    const baseSlug = slugify(data.name) || 'produto';
    let slug = baseSlug;
    let suffix = 2;
    while ((await query<{ id: number }[]>('SELECT id FROM products WHERE slug = :slug', { slug })).length) {
      slug = `${baseSlug}-${suffix++}`;
    }
    const result = await query<{ insertId: number }>(
      `INSERT INTO products
        (category_id, name, slug, description, price, promo_price, stock, image_url, badge, featured, sort_order, active,
          brand, sizes, colors, variants_json, status)
       VALUES
        (:categoryId, :name, :slug, :description, :price, :promoPrice, :stock, :imageUrl, :badge, :featured, :sortOrder, :active,
          :brand, :sizes, :colors, :variantsJson, :status)`,
      {
        ...data,
        slug,
        status: data.status,
        brand: data.brand || null,
        sizes: data.sizes || null,
        colors: data.colors || null,
        featured: data.featured ? 1 : 0,
        // Rascunho não aparece no catálogo público mesmo com active ligado.
        active: data.status === 'draft' ? 0 : (data.active ? 1 : 0),
        badge: data.badge || null,
      },
    );
    res.status(201).json({ id: result.insertId, slug });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao criar produto:', error);
    res.status(500).json({ error: 'Não foi possível criar o produto.' });
  }
});

adminRouter.put('/products/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = prepararProduto(productEditSchema.parse(req.body));
    const exists = await query<{ id: number; status: 'draft' | 'published' }[]>('SELECT id, status FROM products WHERE id = :id', { id });
    if (!exists.length) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const finalStatus = data.status ?? exists[0].status ?? 'published';

    // Publicação não exige descrição, preço, tamanho, cor ou estoque.
    // Apenas nome, categoria e foto principal continuam obrigatórios.
    const missing: string[] = [];
    if (data.name.trim().length < 2) missing.push('nome');
    if (!data.imageUrl.trim()) missing.push('foto principal');
    if (missing.length) {
      res.status(400).json({ error: `Não é possível salvar sem: ${missing.join(', ')}.` });
      return;
    }

    await query(
      `UPDATE products SET category_id = :categoryId, name = :name, description = :description,
        price = :price, promo_price = :promoPrice, stock = :stock, image_url = :imageUrl, badge = :badge,
        featured = :featured, sort_order = :sortOrder, active = :active, brand = :brand, sizes = :sizes,
        colors = :colors, variants_json = :variantsJson, status = :status WHERE id = :id`,
      {
        ...data,
        id,
        status: finalStatus,
        featured: data.featured ? 1 : 0,
        active: finalStatus === 'draft' ? 0 : (data.active ? 1 : 0),
        badge: data.badge || null,
        brand: data.brand || null,
        sizes: data.sizes || null,
        colors: data.colors || null,
      },
    );
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao editar produto:', error);
    res.status(500).json({ error: 'Não foi possível editar o produto.' });
  }
});

adminRouter.delete('/products/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const used = await query<{ total: number }[]>(
      'SELECT COUNT(*) AS total FROM order_items WHERE product_id = :id',
      { id },
    );
    if (Number(used[0].total) > 0) {
      res.status(409).json({ error: 'Este produto já aparece em pedidos. Desative-o em vez de excluí-lo.' });
      return;
    }
    const result = await query<{ affectedRows: number }>('DELETE FROM products WHERE id = :id', { id });
    if (!result.affectedRows) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao excluir produto:', error);
    res.status(500).json({ error: 'Não foi possível excluir o produto.' });
  }
});

adminRouter.get('/orders', async (_req, res) => {
  try {
    // Lista administrativa: s? colunas necess?rias ? tabela. Nunca devolver
    // donor_proof/donor_card, endere?o ou e-mail do cliente nesta rota.
    const orders = await query(`
      SELECT o.id, o.total, o.discount, o.coupon, o.status, o.payment_method,
             o.created_at, u.name AS customer, COUNT(oi.id) AS item_types
      FROM orders o JOIN users u ON u.id = o.user_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
      GROUP BY o.id ORDER BY o.created_at DESC
    `);
    res.json(orders);
  } catch (error) {
    console.error('Erro ao listar pedidos:', error);
    res.status(500).json({ error: 'N?o foi poss?vel carregar os pedidos.' });
  }
});

adminRouter.get('/orders/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) { res.status(400).json({ error: 'Pedido inv?lido.' }); return; }
    const rows = await query<any[]>(`
      SELECT o.id, o.user_id, o.total, o.discount, o.coupon, o.donor_card, o.status, o.payment_method,
             o.created_at, o.updated_at, o.customer_name, o.customer_email, o.shipping_address,
             o.shipping_city, o.shipping_zip, u.name AS account_name, u.email AS account_email
      FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = :id
    `, { id });
    const order = rows[0];
    if (!order) { res.status(404).json({ error: 'Pedido n?o encontrado.' }); return; }
    const items = await query<any[]>(`
      SELECT oi.id, oi.product_id, oi.product_name, oi.unit_price, oi.quantity, oi.size,
             p.image_url, p.slug
      FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = :id ORDER BY oi.id ASC
    `, { id });
    res.json({
      ...order,
      total: Number(order.total), discount: Number(order.discount ?? 0),
      donor_card: Boolean(order.donor_card),
      items: items.map((i: any) => ({ ...i, unit_price: Number(i.unit_price), quantity: Number(i.quantity) })),
    });
  } catch (error) {
    console.error('Erro ao carregar pedido admin:', error);
    res.status(500).json({ error: 'N?o foi poss?vel carregar o pedido.' });
  }
});

adminRouter.patch('/orders/:id/status', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    const { status } = statusSchema.parse(req.body);
    await connection.beginTransaction();
    const [atuais] = await connection.execute<RowDataPacket[]>(
      'SELECT status FROM orders WHERE id = :id FOR UPDATE', { id },
    );
    const pedido = atuais[0] as { status: string } | undefined;
    if (!pedido) {
      await connection.rollback();
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }
    // Reabrir um pedido cancelado devolveria estoque duas vezes: bloqueia.
    if (pedido.status === 'cancelled' && status !== 'cancelled') {
      await connection.rollback();
      res.status(400).json({ error: 'Pedido cancelado não pode ser reativado.' });
      return;
    }
    if (status === 'cancelled' && pedido.status !== 'cancelled') {
      const [itens] = await connection.execute<RowDataPacket[]>(
        'SELECT product_id, quantity FROM order_items WHERE order_id = :id', { id },
      );
      for (const item of itens as unknown as Array<{ product_id: number; quantity: number }>) {
        await connection.execute(
          'UPDATE products SET stock = stock + :quantidade WHERE id = :produtoId',
          { quantidade: Number(item.quantity), produtoId: Number(item.product_id) },
        );
      }
    }
    await connection.execute('UPDATE orders SET status = :status WHERE id = :id', { status, id });
    await connection.commit();
    res.json({ ok: true });
  } catch (error) {
    await connection.rollback();
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao atualizar pedido:', error);
    res.status(500).json({ error: 'Não foi possível atualizar o pedido.' });
  } finally {
    connection.release();
  }
});

adminRouter.get('/users', async (_req, res) => {
  try {
    const users = await query(`
      SELECT u.id, u.name, u.email, u.role, u.created_at,
             COUNT(DISTINCT o.id) AS orders
      FROM users u LEFT JOIN orders o ON o.user_id = u.id
      GROUP BY u.id ORDER BY u.created_at DESC
    `);
    res.json(users);
  } catch (error) {
    console.error('Erro ao listar usuários:', error);
    res.status(500).json({ error: 'Não foi possível carregar os usuários.' });
  }
});

adminRouter.patch('/users/:id/role', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { role } = roleSchema.parse(req.body);
    if (id === req.user!.id) {
      res.status(400).json({ error: 'Você não pode alterar o seu próprio perfil.' });
      return;
    }
    const alvos = await query<{ email: string }[]>('SELECT email FROM users WHERE id = :id', { id });
    if (!alvos.length) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }
    const emailAlvo = alvos[0].email?.trim().toLowerCase() ?? '';
    // Promoção só para contas da allowlist: não criamos "admins de banco" que
    // depois não passariam no requireAdmin e continuariam vendo pedidos.
    if (!config.adminEmails.includes(emailAlvo)) {
      res.status(403).json({ error: 'Somente contas autorizadas no painel podem receber este papel.' });
      return;
    }
    const result = await query<{ affectedRows: number }>('UPDATE users SET role = :role WHERE id = :id', {
      role,
      id,
    });
    if (!result.affectedRows) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao alterar perfil:', error);
    res.status(500).json({ error: 'Não foi possível alterar o perfil.' });
  }
});

adminRouter.delete('/users/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user!.id) {
      res.status(400).json({ error: 'Você não pode excluir a sua própria conta.' });
      return;
    }
    const result = await query<{ affectedRows: number }>('DELETE FROM users WHERE id = :id', { id });
    if (!result.affectedRows) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao excluir usuário:', error);
    res.status(500).json({ error: 'Não foi possível excluir o usuário (ele pode ter pedidos vinculados).' });
  }
});

// --- HYPE FIND / MEU CATÁLOGO (admin, sem expor imagens privadas) ---
adminRouter.get('/hype-find/searches', async (_req, res) => {
  try {
    await garantirSchemaHypeFind();
    const rows = await query<RowDataPacket[]>(`
      SELECT s.id, s.user_id, u.name AS user_name, u.email AS user_email,
             s.termo, s.cor, s.grupo, s.source_type, s.external_status,
             s.external_error_code, s.total, s.duration_ms,
             (s.foto_hash IS NOT NULL) AS tem_foto, s.created_at
      FROM hype_find_searches s
      LEFT JOIN users u ON u.id = s.user_id
      ORDER BY s.id DESC LIMIT 200
    `);
    res.json(rows.map((r) => ({
      id: Number(r.id), userId: Number(r.user_id), userName: r.user_name, userEmail: r.user_email,
      termo: r.termo, cor: r.cor, grupo: r.grupo, sourceType: r.source_type,
      externalStatus: r.external_status, externalErrorCode: r.external_error_code,
      total: Number(r.total ?? 0), durationMs: r.duration_ms == null ? null : Number(r.duration_ms),
      temFoto: Boolean(r.tem_foto), createdAt: r.created_at,
    })));
  } catch (error) {
    console.error('Erro ao listar buscas HYPE FIND:', error);
    res.status(500).json({ error: 'Não foi possível carregar buscas do HYPE FIND.' });
  }
});

adminRouter.get('/hype-find/stats', async (_req, res) => {
  try {
    await garantirSchemaHypeFind();
    const [totais] = await query<RowDataPacket[]>(`
      SELECT COUNT(*) AS totalSearches, COUNT(DISTINCT user_id) AS usersWithSearches,
             SUM(CASE WHEN foto_hash IS NOT NULL THEN 1 ELSE 0 END) AS searchesWithPhoto,
             SUM(CASE WHEN external_status = 'erro' THEN 1 ELSE 0 END) AS externalErrors
      FROM hype_find_searches
    `);
    const [catalogos] = await query<RowDataPacket[]>('SELECT COUNT(*) AS total, COUNT(DISTINCT user_id) AS users FROM hype_find_catalogs');
    const [itens] = await query<RowDataPacket[]>('SELECT COUNT(*) AS total, SUM(CASE WHEN is_favorite=1 THEN 1 ELSE 0 END) AS favorites FROM hype_find_saved_items');
    const [imagens] = await query<RowDataPacket[]>('SELECT COUNT(*) AS total, COALESCE(SUM(size_bytes),0) AS bytes FROM hype_find_images WHERE deleted_at IS NULL');
    const porDia = await query<RowDataPacket[]>(`
      SELECT DATE(created_at) AS dia, COUNT(*) AS total
      FROM hype_find_searches WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY)
      GROUP BY DATE(created_at) ORDER BY dia ASC
    `);
    res.json({
      searches: {
        total: Number(totais?.totalSearches ?? 0),
        users: Number(totais?.usersWithSearches ?? 0),
        withPhoto: Number(totais?.searchesWithPhoto ?? 0),
        externalErrors: Number(totais?.externalErrors ?? 0),
      },
      catalogs: { total: Number(catalogos?.total ?? 0), users: Number(catalogos?.users ?? 0) },
      savedItems: { total: Number(itens?.total ?? 0), favorites: Number(itens?.favorites ?? 0) },
      images: { total: Number(imagens?.total ?? 0), bytes: Number(imagens?.bytes ?? 0) },
      byDay: porDia.map((r) => ({ day: String(r.dia), total: Number(r.total) })),
    });
  } catch (error) {
    console.error('Erro ao carregar stats HYPE FIND:', error);
    res.status(500).json({ error: 'Não foi possível carregar estatísticas do HYPE FIND.' });
  }
});

adminRouter.get('/hype-find/settings', async (_req, res) => {
  try {
    await garantirSchemaHypeFind();
    const rows = await query<RowDataPacket[]>('SELECT chave, valor, atualizado_em FROM hype_find_settings ORDER BY chave ASC');
    const settings = Object.fromEntries(rows.map((r) => [String(r.chave), r.valor]));
    const integrations = await query<RowDataPacket[]>(`
      SELECT id, provider, enabled, mode, base_url, timeout_ms, monthly_budget_cents, cost_per_call_cents, updated_at
      FROM hype_find_integration_configs ORDER BY provider ASC
    `);
    res.json({
      settings,
      integrations: integrations.map((r) => ({
        id: Number(r.id), provider: r.provider, enabled: Boolean(r.enabled), mode: r.mode,
        baseUrl: r.base_url, timeoutMs: r.timeout_ms == null ? null : Number(r.timeout_ms),
        monthlyBudgetCents: r.monthly_budget_cents == null ? null : Number(r.monthly_budget_cents),
        costPerCallCents: r.cost_per_call_cents == null ? null : Number(r.cost_per_call_cents),
        updatedAt: r.updated_at,
      })),
    });
  } catch (error) {
    console.error('Erro ao carregar settings HYPE FIND:', error);
    res.status(500).json({ error: 'Não foi possível carregar configurações do HYPE FIND.' });
  }
});

adminRouter.get('/meu-catalogo/stats', async (_req, res) => {
  try {
    await garantirSchemaHypeFind();
    const [catalogos] = await query<RowDataPacket[]>('SELECT COUNT(*) AS total, COUNT(DISTINCT user_id) AS users FROM hype_find_catalogs');
    const [itens] = await query<RowDataPacket[]>(`
      SELECT COUNT(*) AS total, SUM(CASE WHEN is_favorite=1 THEN 1 ELSE 0 END) AS favorites,
             SUM(CASE WHEN item_type='produto_interno' THEN 1 ELSE 0 END) AS internos,
             SUM(CASE WHEN item_type='resultado_externo' THEN 1 ELSE 0 END) AS externos,
             SUM(CASE WHEN item_type='foto_pesquisa' THEN 1 ELSE 0 END) AS fotos,
             SUM(CASE WHEN item_type='referencia_ilustrativa' THEN 1 ELSE 0 END) AS ilustrativas
      FROM hype_find_saved_items
    `);
    res.json({
      catalogs: { total: Number(catalogos?.total ?? 0), users: Number(catalogos?.users ?? 0) },
      items: {
        total: Number(itens?.total ?? 0), favorites: Number(itens?.favorites ?? 0),
        internos: Number(itens?.internos ?? 0), externos: Number(itens?.externos ?? 0), fotos: Number(itens?.fotos ?? 0),
        ilustrativas: Number(itens?.ilustrativas ?? 0),
      },
    });
  } catch (error) {
    console.error('Erro ao carregar stats Meu Catálogo:', error);
    res.status(500).json({ error: 'Não foi possível carregar estatísticas do Meu Catálogo.' });
  }
});
