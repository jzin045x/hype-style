import { createHash } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool, query } from '../db.js';
import { isAdminAutorizado, requireAuth } from '../middleware/auth.js';
import { arquivoValido } from '../utils/image.js';
import { calcularDescontoCupom, precoEfetivo } from '../commerce-rules.js';
import { calcularIdade, precisaDeAutorizacao } from './guardian-authorization.js';

export const ordersRouter = Router();
ordersRouter.use(requireAuth);

/** Itens da compra direta: o servidor ignora qualquer preço enviado pelo navegador. */
const itemDiretoSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
  size: z.string().trim().min(1).max(10).optional(),
});

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, 'Informe o nome do destinatário.').max(120),
  customerEmail: z.string().trim().toLowerCase().email('E-mail inválido.'),
  shippingAddress: z.string().trim().min(5, 'Informe o endereço de entrega.').max(255),
  shippingCity: z.string().trim().min(2, 'Informe a cidade.').max(120),
  shippingZip: z.string().trim().min(5, 'Informe o CEP.').max(20),
  paymentMethod: z.enum(['pix', 'credit_card', 'debit_card']),
  coupon: z.string().trim().max(30).optional(),
  useDonorDiscount: z.boolean().optional(),
  donorCard: z.string().trim().min(4, 'Informe o número da carteirinha de doador.').max(80).optional(),
  /** Comprovante da carteirinha em data URL (imagem ou PDF), obrigatório no desconto de doador. */
  donorProof: z.string().min(100).max(2_200_000).optional(),
  donorProofName: z.string().trim().max(180).optional(),
  items: z.array(itemDiretoSchema).min(1).max(50).optional(),
});

/** Comprovante aceita imagem ou PDF; a validação real está em utils/image.ts. */
export function comprovanteValido(dataUrl: string): boolean {
  return arquivoValido(dataUrl, true);
}

interface CartItem {
  product_id: number;
  quantity: number;
  name: string;
  price: number;
  stock: number;
  size?: string | null;
  category_id?: number | null;
}

interface CupomRow {
  code: string;
  discount_type?: string;
  percent: number | string;
  fixed_value?: number | string | null;
  min_value: number | string | null;
  max_discount: number | string | null;
  valid_from: string | null;
  valid_until: string | null;
  eligible_products: string | null;
  eligible_categories: string | null;
  usage_limit: number | string | null;
  used_count: number | string;
  exclusive_customers: string | null;
  stackable: number | string;
}

interface TentativaRow {
  fingerprint: string;
  order_id: number;
  response_json: string;
}

function respostaPedido(id: number, subtotal: number, desconto: number, cupom: string | null, total: number) {
  return { id, subtotal, discount: desconto, coupon: cupom, total, status: 'pending' };
}

ordersRouter.post('/', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const data = checkoutSchema.parse(req.body);
    await connection.beginTransaction();

    // Verificação de idade no servidor: o front nunca é fonte da verdade.
    // Sem data não se presume maioridade; menor só compra com autorização confirmada.
    const [perfis] = await connection.execute<RowDataPacket[]>(
      'SELECT birth_date FROM users WHERE id = :userId FOR UPDATE',
      { userId: req.user!.id },
    );
    const nascimento = perfis[0]?.birth_date ?? null;
    if (calcularIdade(nascimento) === null) {
      await connection.rollback();
      res.status(422).json({ error: 'Complete sua data de nascimento no perfil para continuar.' });
      return;
    }
    const [autorizacoes] = await connection.execute<RowDataPacket[]>(
      `SELECT id FROM guardian_authorizations
       WHERE user_id = :userId AND status = 'confirmed'
       ORDER BY confirmed_at DESC LIMIT 1`,
      { userId: req.user!.id },
    );
    const autorizacaoConfirmada = autorizacoes.length > 0;
    if (precisaDeAutorizacao(nascimento, autorizacaoConfirmada)) {
      await connection.rollback();
      res.status(403).json({ error: 'Autorização do responsável pendente. Confirme antes de finalizar a compra.' });
      return;
    }
    const guardianAuthorizationId = autorizacaoConfirmada ? Number(autorizacoes[0].id) : null;

    let cartId: number | null = null;
    let items: CartItem[] = [];
    const itensDiretos = data.items ?? [];

    if (itensDiretos.length > 0) {
      // Compra direta: valida os itens escolhidos contra o banco e não lê/apaga o carrinho.
      const ids = itensDiretos.map((item) => item.productId);
      if (new Set(ids).size !== ids.length) {
        await connection.rollback();
        res.status(400).json({ error: 'Este produto aparece mais de uma vez na compra.' });
        return;
      }
      const marcadores = ids.map((_, indice) => `:id${indice}`).join(', ');
      const parametros: Record<string, number> = {};
      ids.forEach((id, indice) => { parametros[`id${indice}`] = id; });
      const [encontrados] = await connection.execute<RowDataPacket[]>(
        `SELECT id, name, price, promo_price, stock, sizes, active, category_id FROM products WHERE id IN (${marcadores})`,
        parametros,
      );
      const porId = new Map(
        (encontrados as unknown as Array<{
          id: number; name: string; price: number; promo_price: number | null; stock: number; sizes: string | null; active: number; category_id: number | null;
        }>).map((produto) => [Number(produto.id), produto]),
      );

      for (const escolhido of itensDiretos) {
        const produto = porId.get(escolhido.productId);
        if (!produto || Number(produto.active) !== 1) {
          await connection.rollback();
          res.status(404).json({ error: 'Um dos produtos da compra não está mais disponível.' });
          return;
        }
        const preco = precoEfetivo(produto.price, produto.promo_price);
        if (preco <= 0) {
          await connection.rollback();
          res.status(400).json({ error: `Preço a definir para "${produto.name}".` });
          return;
        }
        if (escolhido.quantity > Number(produto.stock)) {
          await connection.rollback();
          res.status(409).json({ error: `Estoque insuficiente para "${produto.name}".` });
          return;
        }
        const tamanhos = String(produto.sizes ?? '').split(',').map((parte) => parte.trim()).filter(Boolean);
        const tamanho = escolhido.size?.trim() ?? '';
        if (tamanhos.length > 0 && !tamanhos.includes(tamanho)) {
          await connection.rollback();
          res.status(400).json({ error: `Selecione um tamanho disponível para "${produto.name}".` });
          return;
        }
        items.push({
          product_id: Number(produto.id),
          quantity: escolhido.quantity,
          name: String(produto.name),
          price: preco,
          stock: Number(produto.stock),
          size: tamanhos.length > 0 ? tamanho : null,
          category_id: produto.category_id ?? null,
        });
      }
    } else {
      const [cartRows] = await connection.execute<RowDataPacket[]>(
        'SELECT id FROM carts WHERE user_id = :userId',
        { userId: req.user!.id },
      );
      if (!cartRows.length) {
        await connection.rollback();
        res.status(400).json({ error: 'Seu carrinho está vazio.' });
        return;
      }
      cartId = cartRows[0].id;
      const [itemRows] = await connection.execute<RowDataPacket[]>(
        `SELECT ci.product_id, ci.quantity, p.name, p.price, p.promo_price, p.stock, p.category_id
         FROM cart_items ci JOIN products p ON p.id = ci.product_id
         WHERE ci.cart_id = :cartId AND p.active = 1`,
        { cartId },
      );
      items = (itemRows as unknown as Array<Omit<CartItem, 'price'> & { price: number | string; promo_price: number | string | null }>)
        .map((item) => ({ ...item, price: precoEfetivo(item.price, item.promo_price) }));
      if (!items.length) {
        await connection.rollback();
        res.status(400).json({ error: 'Seu carrinho está vazio.' });
        return;
      }
    }

    for (const item of items) {
      if (item.quantity > item.stock) {
        await connection.rollback();
        res.status(409).json({ error: `Estoque insuficiente para "${item.name}".` });
        return;
      }
    }

    // Idempotencia opcional: sem cabecalho, o fluxo permanece identico ao atual.
    const chave = req.header('Idempotency-Key')?.trim();
    if (chave && !/^[A-Za-z0-9._-]{8,100}$/.test(chave)) {
      await connection.rollback();
      res.status(400).json({ error: 'Chave de idempotência inválida.' });
      return;
    }
    const assinatura = JSON.stringify({
      itens: items.map((item) => ({ product_id: item.product_id, quantity: item.quantity, size: item.size ?? null }))
        .sort((a, b) => a.product_id - b.product_id),
      cliente: [data.customerName, data.customerEmail],
      entrega: [data.shippingAddress, data.shippingCity, data.shippingZip],
      pagamento: data.paymentMethod,
      cupom: data.coupon?.trim().toUpperCase() ?? null,
      doador: Boolean(data.useDonorDiscount),
      carteirinha: data.donorCard?.trim().toUpperCase() ?? null,
      // O anexo faz parte da proposta do pedido: a mesma chave com outro
      // arquivo não pode devolver o pedido anterior como se fosse igual.
      anexo: data.donorProof ? createHash('sha256').update(data.donorProof).digest('hex') : null,
      nomeAnexo: data.donorProofName?.trim() ?? null,
    });
    const fingerprint = chave ? createHash('sha256').update(assinatura).digest('hex') : '';
    if (chave) {
      const [anteriores] = await connection.execute<RowDataPacket[]>(
        `SELECT fingerprint, order_id, response_json FROM order_idempotency
         WHERE idempotency_key = :chave AND user_id = :userId`,
        { chave, userId: req.user!.id },
      );
      const anterior = anteriores[0] as TentativaRow | undefined;
      if (anterior) {
        await connection.rollback();
        if (anterior.fingerprint !== fingerprint) {
          res.status(409).json({ error: 'Esta tentativa já foi usada com outros dados. Recarregue a página.' });
          return;
        }
        res.setHeader('X-Idempotent-Replay', 'true');
        res.status(200).json(JSON.parse(anterior.response_json));
        return;
      }
    }

    const subtotal = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);

    // Descontos do TCC: 35% para doadores (com carteirinha) e cupons ate 40%.
    const [usuarios] = await connection.execute<RowDataPacket[]>(
      'SELECT is_donor, email FROM users WHERE id = :userId',
      { userId: req.user!.id },
    );
    const usuario = usuarios[0] as { is_donor?: number; email?: string } | undefined;
    let percentual = 0;
    let tipoDesconto: 'percent' | 'fixed' = 'percent';
    let valorFixo: number | null = null;
    let baseDesconto = subtotal;
    let tetoDesconto: number | null = null;
    let cupomAplicado: string | null = null;
    let carteirinha: string | null = null;

    if (data.useDonorDiscount) {
      // O cliente pode marcar "sou doador" no próprio checkout. Aqui o backend
      // valida carteirinha e anexo e salva a condição no perfil na mesma
      // transação do pedido: sem anexo válido não há desconto nem persistência.
      if (!data.donorCard) {
        await connection.rollback();
        res.status(400).json({ error: 'Informe o número da carteirinha de doador.' });
        return;
      }
      if (!data.donorProof || !comprovanteValido(data.donorProof)) {
        await connection.rollback();
        res.status(400).json({ error: 'Anexe a foto ou o PDF da carteirinha de doador para usar o desconto.' });
        return;
      }
      percentual = 35;
      cupomAplicado = 'DOADOR35';
      carteirinha = data.donorCard;
      await connection.execute(
        'UPDATE users SET is_donor = 1 WHERE id = :userId',
        { userId: req.user!.id },
      );
    } else {
      const codigo = data.coupon?.trim().toUpperCase() || '';
      if (codigo) {
        if (codigo === 'DOADOR35') {
          await connection.rollback();
          res.status(400).json({ error: 'O desconto de doador exige carteirinha e comprovante no checkout.' });
          return;
        }
        const [cupons] = await connection.execute<RowDataPacket[]>(
          `SELECT code, discount_type, percent, fixed_value, min_value, max_discount, valid_from, valid_until,
                  eligible_products, eligible_categories, usage_limit, used_count,
                  exclusive_customers, stackable
           FROM coupons WHERE code = :code AND active = 1
           FOR UPDATE`,
          { code: codigo },
        );
        const encontrado = cupons[0] as CupomRow | undefined;
        if (encontrado) {
          const hoje = new Date().toISOString().slice(0, 10);
          if (encontrado.valid_from && hoje < encontrado.valid_from) {
            await connection.rollback();
            res.status(400).json({ error: 'Este cupom ainda não está válido.' });
            return;
          }
          if (encontrado.valid_until && hoje > encontrado.valid_until) {
            await connection.rollback();
            res.status(400).json({ error: 'Cupom expirado.' });
            return;
          }
          const minimo = Number(encontrado.min_value ?? 0);
          if (subtotal < minimo) {
            await connection.rollback();
            res.status(400).json({ error: `Cupom válido apenas para compras acima de R$ ${minimo.toFixed(2).replace('.', ',')}.` });
            return;
          }
          const limite = Number(encontrado.usage_limit ?? 0);
          if (limite > 0 && Number(encontrado.used_count ?? 0) >= limite) {
            await connection.rollback();
            res.status(400).json({ error: 'Este cupom atingiu o limite de utilizações.' });
            return;
          }
          if (encontrado.exclusive_customers) {
            let permitidos: unknown[] = [];
            try {
              const bruto: unknown = JSON.parse(encontrado.exclusive_customers);
              if (Array.isArray(bruto)) permitidos = bruto;
              else throw new Error('formato inválido');
            } catch {
              await connection.rollback();
              res.status(400).json({ error: 'Cupom indisponível no momento. Tente outro código.' });
              return;
            }
            const autorizado = permitidos.some((valor) => {
              if (typeof valor === 'number') return valor === Number(req.user!.id);
              if (typeof valor === 'string' && valor.includes('@')) {
                return valor.trim().toLowerCase() === String(usuario?.email ?? '').toLowerCase();
              }
              return false;
            });
            if (permitidos.length > 0 && !autorizado) {
              await connection.rollback();
              res.status(400).json({ error: 'Este cupom é exclusivo para outros clientes.' });
              return;
            }
          }
          let produtos: number[] | null = null;
          if (encontrado.eligible_products) {
            try {
              const bruto: unknown = JSON.parse(encontrado.eligible_products);
              if (Array.isArray(bruto)) {
                produtos = bruto.map(Number).filter((id): id is number => Number.isFinite(id));
              }
            } catch {
              produtos = null;
            }
          }
          let categorias: number[] | null = null;
          if (encontrado.eligible_categories) {
            try {
              const bruto: unknown = JSON.parse(encontrado.eligible_categories);
              if (Array.isArray(bruto)) {
                categorias = bruto.map(Number).filter((id): id is number => Number.isFinite(id));
              }
            } catch {
              categorias = null;
            }
          }
          if (produtos?.length || categorias?.length) {
            const elegiveis = items.filter((item) =>
              (!produtos?.length || produtos.includes(item.product_id)) &&
              (!categorias?.length || categorias.includes(Number(item.category_id))));
            baseDesconto = elegiveis.reduce((soma, item) => soma + Number(item.price) * item.quantity, 0);
            if (baseDesconto <= 0) {
              await connection.rollback();
              res.status(400).json({ error: 'Cupom não se aplica aos itens do carrinho.' });
              return;
            }
          }
          tipoDesconto = encontrado.discount_type === 'fixed' ? 'fixed' : 'percent';
          valorFixo = tipoDesconto === 'fixed' ? Number(encontrado.fixed_value ?? 0) : null;
          if (tipoDesconto === 'fixed' && !(Number.isFinite(valorFixo) && Number(valorFixo) > 0)) {
            await connection.rollback();
            res.status(400).json({ error: 'Cupom inválido ou expirado.' });
            return;
          }
          percentual = tipoDesconto === 'fixed' ? 0 : Number(encontrado.percent);
          cupomAplicado = String(encontrado.code);
          const teto = encontrado.max_discount === null ? null : Number(encontrado.max_discount);
          tetoDesconto = teto !== null && Number.isFinite(teto) && teto > 0 ? teto : null;
        } else if (data.coupon) {
          await connection.rollback();
          res.status(400).json({ error: 'Cupom inválido ou expirado.' });
          return;
        }
      }
    }

    const desconto = calcularDescontoCupom({
      tipo: tipoDesconto,
      percent: percentual,
      fixedValue: valorFixo,
      base: baseDesconto,
      teto: tetoDesconto,
    });
    const total = Number((subtotal - desconto).toFixed(2));

    // Endereco vai para a tabela addresses na mesma transacao do pedido.
    const [addressResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO addresses (user_id, label, recipient, street, city, zip)
       VALUES (:userId, 'Entrega', :recipient, :street, :city, :zip)`,
      {
        userId: req.user!.id,
        recipient: data.customerName,
        street: data.shippingAddress,
        city: data.shippingCity,
        zip: data.shippingZip,
      },
    );
    const addressId = addressResult.insertId;

    const [orderResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO orders
        (user_id, total, discount, coupon, donor_card, donor_proof, donor_proof_name, status, customer_name, customer_email, shipping_address,
         shipping_city, shipping_zip, address_id, guardian_authorization_id, payment_method)
       VALUES
        (:userId, :total, :discount, :coupon, :donorCard, :donorProof, :donorProofName, 'pending', :customerName, :customerEmail, :shippingAddress,
         :shippingCity, :shippingZip, :addressId, :guardianAuthorizationId, :paymentMethod)`,
      {
        userId: req.user!.id,
        total: total.toFixed(2),
        discount: desconto.toFixed(2),
        coupon: cupomAplicado,
        donorCard: carteirinha,
        donorProof: carteirinha ? data.donorProof ?? null : null,
        donorProofName: carteirinha ? data.donorProofName ?? null : null,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        shippingAddress: data.shippingAddress,
        shippingCity: data.shippingCity,
        shippingZip: data.shippingZip,
        addressId,
        guardianAuthorizationId,
        paymentMethod: data.paymentMethod,
      },
    );
    const orderId = orderResult.insertId;

    if (cupomAplicado && cupomAplicado !== 'DOADOR35') {
      await connection.execute(
        'UPDATE coupons SET used_count = used_count + 1 WHERE code = :code',
        { code: cupomAplicado },
      );
    }

    for (const item of items) {
      await connection.execute(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, size)
         VALUES (:orderId, :productId, :productName, :unitPrice, :quantity, :size)`,
        {
          orderId,
          productId: item.product_id,
          productName: item.name,
          unitPrice: item.price,
          quantity: item.quantity,
          size: item.size ?? null,
        },
      );
      // UPDATE condicional: nunca deixa o estoque negativo, mesmo com pedidos simultâneos.
      const [baixa] = await connection.execute<ResultSetHeader>(
        'UPDATE products SET stock = stock - :quantity WHERE id = :productId AND stock >= :quantity',
        { quantity: item.quantity, productId: item.product_id },
      );
      if (baixa.affectedRows !== 1) {
        await connection.rollback();
        res.status(409).json({ error: `Estoque insuficiente para "${item.name}".` });
        return;
      }
    }

    // Na compra direta o carrinho do cliente fica exatamente como estava.
    if (cartId !== null) {
      await connection.execute('DELETE FROM cart_items WHERE cart_id = :cartId', { cartId });
    }
    const resposta = respostaPedido(orderId, subtotal, desconto, cupomAplicado, total);

    if (chave) {
      try {
        await connection.execute(
          `INSERT INTO order_idempotency (idempotency_key, user_id, fingerprint, order_id, response_json)
           VALUES (:chave, :userId, :fingerprint, :orderId, :resposta)`,
          {
            chave, userId: req.user!.id, fingerprint, orderId,
            resposta: JSON.stringify(resposta),
          },
        );
      } catch (erro) {
        if ((erro as { code?: string }).code !== 'ER_DUP_ENTRY') throw erro;
        await connection.rollback();
        const concorrentes = await query<TentativaRow[]>(
          `SELECT fingerprint, order_id, response_json FROM order_idempotency
           WHERE idempotency_key = :chave AND user_id = :userId`,
          { chave, userId: req.user!.id },
        );
        const concorrente = concorrentes[0];
        if (!concorrente) throw erro;
        if (concorrente.fingerprint !== fingerprint) {
          res.status(409).json({ error: 'Esta tentativa já foi usada com outros dados. Recarregue a página.' });
          return;
        }
        res.setHeader('X-Idempotent-Replay', 'true');
        res.status(200).json(JSON.parse(concorrente.response_json));
        return;
      }
    }

    await connection.commit();
    res.status(201).json(resposta);
  } catch (error) {
    await connection.rollback();
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao finalizar pedido:', error);
    res.status(500).json({ error: 'Não foi possível finalizar o pedido.' });
  } finally {
    connection.release();
  }
});

/** Cliente cancela só pedidos pendentes; o estoque baixado na criação é devolvido. */
ordersRouter.patch('/:id/cancel', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Pedido inválido.' });
      return;
    }
    await connection.beginTransaction();
    const [linhas] = await connection.execute<RowDataPacket[]>(
      'SELECT user_id, status FROM orders WHERE id = :id FOR UPDATE', { id },
    );
    const pedido = linhas[0] as { user_id: number; status: string } | undefined;
    if (!pedido || (pedido.user_id !== req.user!.id && !isAdminAutorizado(req.user))) {
      await connection.rollback();
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }
    if (pedido.status !== 'pending') {
      await connection.rollback();
      res.status(409).json({ error: 'Só é possível cancelar pedidos pendentes.' });
      return;
    }
    const [itens] = await connection.execute<RowDataPacket[]>(
      'SELECT product_id, quantity FROM order_items WHERE order_id = :id', { id },
    );
    for (const item of itens as unknown as Array<{ product_id: number; quantity: number }>) {
      await connection.execute(
        'UPDATE products SET stock = stock + :quantidade WHERE id = :produtoId',
        { quantidade: Number(item.quantity), produtoId: Number(item.product_id) },
      );
    }
    await connection.execute("UPDATE orders SET status = 'cancelled' WHERE id = :id", { id });
    await connection.commit();
    res.json({ ok: true, status: 'cancelled' });
  } catch (error) {
    await connection.rollback();
    console.error('Erro ao cancelar pedido:', error);
    res.status(500).json({ error: 'Não foi possível cancelar o pedido.' });
  } finally {
    connection.release();
  }
});

ordersRouter.get('/my', async (req, res) => {
  try {
    const orders = await query<Record<string, unknown>[]>(
      `SELECT o.id, o.total, o.status, o.created_at, o.payment_method,
              COUNT(oi.id) AS item_types, SUM(oi.quantity) AS items
       FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = :userId
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      { userId: req.user!.id },
    );
    res.json(orders);
  } catch (error) {
    console.error('Erro ao listar pedidos:', error);
    res.status(500).json({ error: 'Não foi possível carregar seus pedidos.' });
  }
});

ordersRouter.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const orders = await query<{ id: number; user_id: number }[]>(
      `SELECT id, user_id, total, discount, coupon, donor_card, status, customer_name, customer_email, shipping_address,
              shipping_city, shipping_zip, payment_method, created_at, updated_at
       FROM orders WHERE id = :id`,
      { id },
    );
    const order = orders[0] as { user_id: number } | undefined;
    if (!order || (order.user_id !== req.user!.id && !isAdminAutorizado(req.user))) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }
    const items = await query(
      'SELECT id, product_id, product_name, unit_price, quantity, size FROM order_items WHERE order_id = :id',
      { id },
    );
    res.json({ ...order, items });
  } catch (error) {
    console.error('Erro ao buscar pedido:', error);
    res.status(500).json({ error: 'Não foi possível carregar o pedido.' });
  }
});
