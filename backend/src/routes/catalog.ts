import { Router } from 'express';
import { query } from '../db.js';
import { SQL_PRECO_EFETIVO } from '../commerce-rules.js';
import type { CategoryRow, ProductImageRow, ProductRow } from '../types.js';

export const catalogRouter = Router();

const PRODUCT_FIELDS = `
  p.id, p.category_id, p.name, p.slug, p.description, p.price, p.promo_price,
  ${SQL_PRECO_EFETIVO} AS effective_price, p.stock, p.image_url, p.badge, p.featured, p.sort_order,
  p.active, p.created_at, p.brand, p.sizes, p.colors, p.variants_json, p.status,
  c.name AS category_name, c.slug AS category_slug
`;

catalogRouter.get('/categories', async (_req, res) => {
  try {
    const categories = await query<CategoryRow[]>(`
      SELECT c.id, c.name, c.slug, COUNT(p.id) AS total
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.active = 1 AND p.status = 'published'
      WHERE c.active = 1
      GROUP BY c.id, c.name, c.slug
      ORDER BY c.sort_order ASC, c.name ASC
    `);
    res.json(categories);
  } catch (error) {
    console.error('Erro ao listar categorias:', error);
    res.status(500).json({ error: 'Não foi possível carregar as categorias.' });
  }
});

function normalizarNomeMarca(nome: string): string {
  return nome.trim().toLowerCase().replace(/\s+/g, ' ');
}

catalogRouter.get('/brands', async (_req, res) => {
  try {
    const rows = await query<{ name: string; total: number }[]>(`
      SELECT p.brand AS name, COUNT(p.id) AS total
      FROM products p
      WHERE p.active = 1 AND p.status = 'published' AND p.brand IS NOT NULL AND p.brand <> ''
      GROUP BY p.brand
      ORDER BY p.brand
    `);

    const consolidado = new Map<string, { name: string; total: number }>();
    for (const row of rows) {
      const nome = String(row.name ?? '').trim();
      const chave = normalizarNomeMarca(nome);
      if (!chave) continue;
      const atual = consolidado.get(chave);
      if (atual) {
        atual.total += Number(row.total) || 0;
      } else {
        consolidado.set(chave, { name: nome, total: Number(row.total) || 0 });
      }
    }

    const brands = Array.from(consolidado.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }),
    );
    res.json(brands);
  } catch (error) {
    console.error('Erro ao listar marcas:', error);
    res.status(500).json({ error: 'N?o foi poss?vel carregar as marcas.' });
  }
});

catalogRouter.get('/products', async (req, res) => {
  try {
    const where: string[] = ["p.active = 1", "p.status = 'published'"];
    const params: Record<string, string> = {};

    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const featured = req.query.featured === '1';
    const size = typeof req.query.size === 'string' ? req.query.size.trim() : '';
    const color = typeof req.query.color === 'string' ? req.query.color.trim() : '';
    const group = typeof req.query.group === 'string' ? req.query.group : '';
    const brand = typeof req.query.brand === 'string' ? req.query.brand.trim() : '';

    if (group === 'roupas') {
      where.push("c.slug IN ('camisetas','moletons','jaquetas','calcas','conjuntos','bermudas')");
    }
    if (group === 'novidades') {
      where.push('p.featured = 1');
    }

    if (size) {
      where.push("FIND_IN_SET(:size, REPLACE(COALESCE(p.sizes, ''), ' ', '')) > 0");
      params.size = size;
    }
    if (color) {
      where.push("FIND_IN_SET(:color, REPLACE(COALESCE(p.colors, ''), ' ', '')) > 0");
      params.color = color;
    }
    if (category) {
      where.push('c.slug = :category');
      params.category = category;
    }
    if (brand) {
      where.push("LOWER(TRIM(p.brand)) = LOWER(TRIM(:brand))");
      params.brand = brand.trim().replace(/\s+/g, ' ');
    }
    if (search) {
      where.push('(p.name LIKE :search OR p.description LIKE :search)');
      params.search = `%${search}%`;
    }
    if (featured) {
      where.push('p.featured = 1');
    }

    const sort = req.query.sort === 'price_asc'
      ? `${SQL_PRECO_EFETIVO} ASC, p.sort_order ASC, p.id DESC`
      : req.query.sort === 'price_desc'
        ? `${SQL_PRECO_EFETIVO} DESC, p.sort_order ASC, p.id DESC`
        : 'p.sort_order ASC, p.created_at DESC';

    const products = await query<ProductRow[]>(
      `SELECT ${PRODUCT_FIELDS}
       FROM products p
       JOIN categories c ON c.id = p.category_id AND c.active = 1
       WHERE ${where.join(' AND ')}
       ORDER BY ${sort}`,
      params,
    );
    res.json(products);
  } catch (error) {
    console.error('Erro ao listar produtos:', error);
    res.status(500).json({ error: 'Não foi possível carregar os produtos.' });
  }
});

catalogRouter.get('/products/:slug', async (req, res) => {
  try {
    const products = await query<ProductRow[]>(
      `SELECT ${PRODUCT_FIELDS} FROM products p
       JOIN categories c ON c.id = p.category_id AND c.active = 1
       WHERE p.slug = :slug AND p.active = 1 AND p.status = 'published'`,
      { slug: req.params.slug },
    );
    if (!products.length) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const images = await query<ProductImageRow[]>(
      'SELECT id, product_id, image_url, position FROM product_images WHERE product_id = :id ORDER BY position',
      { id: products[0].id },
    );
    res.json({ ...products[0], images });
  } catch (error) {
    console.error('Erro ao buscar produto:', error);
    res.status(500).json({ error: 'Não foi possível carregar o produto.' });
  }
});
