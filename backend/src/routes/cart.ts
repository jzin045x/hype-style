import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { SQL_PRECO_EFETIVO } from '../commerce-rules.js';
import { requireAuth } from '../middleware/auth.js';
import type { ProductRow } from '../types.js';

export const cartRouter = Router();
cartRouter.use(requireAuth);

const itemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
});
const quantitySchema = z.object({ quantity: z.number().int().min(0).max(99) });

async function getCartId(userId: number): Promise<number> {
  await query('INSERT IGNORE INTO carts (user_id) VALUES (:userId)', { userId });
  const carts = await query<{ id: number }[]>('SELECT id FROM carts WHERE user_id = :userId', { userId });
  return carts[0].id;
}

async function readCart(cartId: number) {
  const items = await query<{
    id: number;
    product_id: number;
    quantity: number;
    name: string;
    slug: string;
    price: number;
    image_url: string;
    stock: number;
    subtotal: number;
  }[]>(
    `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.slug,
            ${SQL_PRECO_EFETIVO} AS price,
            p.image_url, p.stock,
            (ci.quantity * ${SQL_PRECO_EFETIVO}) AS subtotal
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.cart_id = :cartId
     ORDER BY ci.id DESC`,
    { cartId },
  );
  const total = items.reduce((sum, item) => sum + Number(item.subtotal), 0);
  return { items, total, count: items.reduce((sum, item) => sum + item.quantity, 0) };
}

cartRouter.get('/', async (req, res) => {
  try {
    const cartId = await getCartId(req.user!.id);
    res.json(await readCart(cartId));
  } catch (error) {
    console.error('Erro ao ler carrinho:', error);
    res.status(500).json({ error: 'Não foi possível carregar o carrinho.' });
  }
});

cartRouter.post('/', async (req, res) => {
  try {
    const data = itemSchema.parse(req.body);
    const products = await query<ProductRow[]>('SELECT * FROM products WHERE id = :id AND active = 1', {
      id: data.productId,
    });
    const product = products[0];
    if (!product) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    if (Number(product.price) <= 0) {
      res.status(400).json({ error: 'Produto com preço a definir não pode ser adicionado ao carrinho.' });
      return;
    }
    if (data.quantity > product.stock) {
      res.status(400).json({ error: `Estoque disponível: ${product.stock} unidade(s).` });
      return;
    }
    const cartId = await getCartId(req.user!.id);
    await query(
      `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (:cartId, :productId, :quantity)
       ON DUPLICATE KEY UPDATE quantity = :quantity`,
      { cartId, productId: data.productId, quantity: data.quantity },
    );
    res.json(await readCart(cartId));
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao adicionar ao carrinho:', error);
    res.status(500).json({ error: 'Não foi possível adicionar o produto ao carrinho.' });
  }
});

cartRouter.put('/:productId', async (req, res) => {
  try {
    const productId = Number(req.params.productId);
    const { quantity } = quantitySchema.parse(req.body);
    const cartId = await getCartId(req.user!.id);

    if (quantity === 0) {
      await query('DELETE FROM cart_items WHERE cart_id = :cartId AND product_id = :productId', {
        cartId,
        productId,
      });
    } else {
      const products = await query<ProductRow[]>('SELECT price, stock FROM products WHERE id = :id AND active = 1', {
        id: productId,
      });
      if (!products.length) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      if (Number(products[0].price) <= 0) {
        res.status(400).json({ error: 'Produto com preço a definir não pode ser adicionado ao carrinho.' });
        return;
      }
      if (quantity > products[0].stock) {
        res.status(400).json({ error: `Estoque disponível: ${products[0].stock} unidade(s).` });
        return;
      }
      await query(
        'UPDATE cart_items SET quantity = :quantity WHERE cart_id = :cartId AND product_id = :productId',
        { quantity, cartId, productId },
      );
    }
    res.json(await readCart(cartId));
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao atualizar carrinho:', error);
    res.status(500).json({ error: 'Não foi possível atualizar o carrinho.' });
  }
});

cartRouter.delete('/:productId', async (req, res) => {
  try {
    const cartId = await getCartId(req.user!.id);
    await query('DELETE FROM cart_items WHERE cart_id = :cartId AND product_id = :productId', {
      cartId,
      productId: Number(req.params.productId),
    });
    res.json(await readCart(cartId));
  } catch (error) {
    console.error('Erro ao remover item:', error);
    res.status(500).json({ error: 'Não foi possível remover o item.' });
  }
});

cartRouter.delete('/', async (req, res) => {
  try {
    const cartId = await getCartId(req.user!.id);
    await query('DELETE FROM cart_items WHERE cart_id = :cartId', { cartId });
    res.json(await readCart(cartId));
  } catch (error) {
    console.error('Erro ao esvaziar carrinho:', error);
    res.status(500).json({ error: 'Não foi possível esvaziar o carrinho.' });
  }
});
