import { Router } from 'express';
import multer from 'multer';
import AdmZip from 'adm-zip';
import path from 'node:path';
import { z } from 'zod';
import { pool, query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { inferMetadata, slugify } from '../utils.js';
import { recognizeTexts } from '../ocr.js';
import { productImagePath, removeProductImage, safeExtension, saveProductImage } from '../uploads.js';
import type { ProductRow } from '../types.js';

export const adminImportRouter = Router();
adminImportRouter.use(requireAdmin);

const MAX_IMAGES = 100;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_ZIP_BYTES = 250 * 1024 * 1024;
const MAX_EXTRA_IMAGES = 10;

interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

interface ImageFile {
  name: string;
  buffer: Buffer;
}

const uploadAny = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ZIP_BYTES, files: 120 },
});

const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_EXTRA_IMAGES },
});

function filesOf(req: import('express').Request): UploadedFile[] {
  return ((req.files as UploadedFile[] | undefined) ?? []).filter((file) => Buffer.isBuffer(file.buffer));
}

function collectImages(files: UploadedFile[]): { images: ImageFile[]; warnings: string[] } {
  const images: ImageFile[] = [];
  const warnings: string[] = [];

  for (const file of files) {
    if (file.originalname.toLowerCase().endsWith('.zip')) {
      try {
        const zip = new AdmZip(file.buffer);
        const entries = zip.getEntries().filter((entry) => !entry.isDirectory && safeExtension(entry.entryName));
        for (const entry of entries) {
          const buffer = entry.getData();
          const name = path.basename(entry.entryName);
          if (!name || name.startsWith('.')) continue;
          if (buffer.length > MAX_IMAGE_BYTES) {
            warnings.push(`${name}: imagem maior que 12 MB, ignorada.`);
            continue;
          }
          images.push({ name, buffer });
        }
        if (entries.length === 0) warnings.push(`${file.originalname}: nenhuma imagem válida dentro do ZIP.`);
      } catch {
        warnings.push(`${file.originalname}: não foi possível abrir o ZIP.`);
      }
      continue;
    }

    if (safeExtension(file.originalname)) {
      images.push({ name: path.basename(file.originalname), buffer: file.buffer });
    } else {
      warnings.push(`${file.originalname}: formato não suportado (use JPG, PNG, WEBP, GIF ou ZIP).`);
    }
  }

  return { images, warnings };
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || 'produto-importado';
  let slug = base;
  let suffix = 2;
  while ((await query<{ id: number }[]>('SELECT id FROM products WHERE slug = :slug', { slug })).length) {
    slug = `${base}-${suffix++}`;
  }
  return slug;
}

/** Importa imagens (ou ZIP) criando um rascunho por imagem. */
adminImportRouter.post('/import', uploadAny.array('files', 120), async (req, res) => {
  const files = filesOf(req);
  if (!files.length) {
    res.status(400).json({ error: 'Selecione ao menos uma imagem ou um arquivo ZIP.' });
    return;
  }

  const { images, warnings } = collectImages(files);
  if (!images.length) {
    res.status(400).json({ error: 'Nenhuma imagem válida foi encontrada.', warnings });
    return;
  }
  if (images.length > MAX_IMAGES) {
    res.status(400).json({
      error: `Limite de ${MAX_IMAGES} imagens por importação. Você enviou ${images.length}.`,
      warnings,
    });
    return;
  }

  try {
    const batch = await query<{ insertId: number }>(
      'INSERT INTO import_batches (source, total, created_by) VALUES (:source, 0, :createdBy)',
      { source: files.map((file) => file.originalname).join(', ').slice(0, 255), createdBy: req.user!.id },
    );

    const categories = await query<{ id: number; slug: string }[]>('SELECT id, slug FROM categories');
    const categoryIds = new Map(categories.map((category) => [category.slug, category.id]));
    const fallbackCategory = categoryIds.get('importados') ?? categories[0]?.id;
    if (!fallbackCategory) throw new Error('Nenhuma categoria disponível para importação.');

    const created: ProductRow[] = [];

    // Salva as fotos primeiro para que o OCR possa ler a marca escrita na peça.
    const saved: Array<{ name: string; imageUrl: string }> = [];
    for (const image of images) {
      const imageUrl = await saveProductImage(image.name, image.buffer);
      saved.push({ name: image.name, imageUrl });
    }
    const ocrTexts = await recognizeTexts(saved.map((item) => productImagePath(item.imageUrl) ?? ''));

    for (const [index, item] of saved.entries()) {
      try {
        const info = inferMetadata(item.name, ocrTexts[index] ?? '');
        const categoryId = (info.categorySlug && categoryIds.get(info.categorySlug)) || fallbackCategory;
        const slug = await uniqueSlug(info.name);

        const result = await query<{ insertId: number }>(
          `INSERT INTO products
            (category_id, name, slug, description, price, stock, image_url, badge,
             featured, active, status, brand, sizes, colors, import_batch)
           VALUES
            (:categoryId, :name, :slug, '', 0, 0, :imageUrl, NULL,
             0, 0, 'draft', :brand, NULL, NULL, :batchId)`,
          { categoryId, name: info.name.slice(0, 160), slug, imageUrl: item.imageUrl, brand: info.brand, batchId: batch.insertId },
        );

        const [row] = await query<ProductRow[]>(
          `SELECT p.*, c.name AS category_name FROM products p
           JOIN categories c ON c.id = p.category_id WHERE p.id = :id`,
          { id: result.insertId },
        );
        if (row) created.push(row);
      } catch (error) {
        warnings.push(`${item.name}: não foi possível criar o produto (${(error as Error).message}).`);
      }
    }

    await query('UPDATE import_batches SET total = :total WHERE id = :id', { total: created.length, id: batch.insertId });

    res.status(201).json({
      batchId: batch.insertId,
      created: created.length,
      warnings,
      products: created,
    });
  } catch (error) {
    console.error('Erro na importação:', error);
    res.status(500).json({ error: 'Não foi possível concluir a importação.' });
  }
});

const publishSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(MAX_IMAGES),
});

/** Publica vários rascunhos de uma vez. Descrição, preço e estoque não são exigidos. */
adminImportRouter.post('/products/publish', async (req, res) => {
  try {
    const { ids } = publishSchema.parse(req.body);
    const placeholders = ids.map((_, index) => `:id${index}`).join(', ');
    const params = Object.fromEntries(ids.map((id, index) => [`id${index}`, id]));
    const rows = await query<ProductRow[]>(`SELECT * FROM products WHERE id IN (${placeholders})`, params);

    const errors: Array<{ id: number; reason: string }> = [];
    const publishable: number[] = [];

    for (const id of ids) {
      const product = rows.find((row) => row.id === id);
      if (!product) {
        errors.push({ id, reason: 'Produto não encontrado.' });
        continue;
      }
      if (product.status === 'published') {
        errors.push({ id, reason: 'Já está publicado.' });
        continue;
      }
      const missing: string[] = [];
      if (!product.name?.trim() || product.name.trim().length < 2) missing.push('nome');
      if (!product.image_url?.trim()) missing.push('foto principal');
      if (!product.category_id) missing.push('categoria');
      if (missing.length) {
        errors.push({ id, reason: `Falta: ${missing.join(', ')}.` });
      } else {
        publishable.push(id);
      }
    }

    if (publishable.length) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        for (const id of publishable) {
          await connection.execute(
            "UPDATE products SET status = 'published', active = 1 WHERE id = :id",
            { id },
          );
        }
        await connection.commit();
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    }

    res.json({ published: publishable.length, ids: publishable, errors });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao publicar produtos:', error);
    res.status(500).json({ error: 'Não foi possível publicar os produtos.' });
  }
});

/** Adiciona fotos extras a um produto existente. */
adminImportRouter.post('/products/:id/images', uploadImages.array('files', MAX_EXTRA_IMAGES), async (req, res) => {
  const id = Number(req.params.id);
  try {
    const [product] = await query<{ id: number }[]>('SELECT id FROM products WHERE id = :id', { id });
    if (!product) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const [countRow] = await query<{ total: number }[]>(
      'SELECT COUNT(*) AS total FROM product_images WHERE product_id = :id',
      { id },
    );
    const current = Number(countRow.total);
    const files = filesOf(req).filter((file) => safeExtension(file.originalname));

    if (!files.length) {
      res.status(400).json({ error: 'Nenhuma imagem válida enviada.' });
      return;
    }
    if (current + files.length > MAX_EXTRA_IMAGES) {
      res.status(400).json({ error: `Máximo de ${MAX_EXTRA_IMAGES} fotos adicionais por produto.` });
      return;
    }

    const inserted: Array<{ id: number; image_url: string }> = [];
    for (const [index, file] of files.entries()) {
      const imageUrl = await saveProductImage(file.originalname, file.buffer);
      const result = await query<{ insertId: number }>(
        'INSERT INTO product_images (product_id, image_url, position) VALUES (:id, :imageUrl, :position)',
        { id, imageUrl, position: current + index },
      );
      inserted.push({ id: result.insertId, image_url: imageUrl });
    }
    res.status(201).json({ images: inserted });
  } catch (error) {
    console.error('Erro ao adicionar fotos:', error);
    res.status(500).json({ error: 'Não foi possível adicionar as fotos.' });
  }
});

/** Remove uma foto adicional. */
adminImportRouter.delete('/products/:id/images/:imageId', async (req, res) => {
  const productId = Number(req.params.id);
  const imageId = Number(req.params.imageId);
  try {
    const [image] = await query<{ id: number; image_url: string }[]>(
      'SELECT id, image_url FROM product_images WHERE id = :imageId AND product_id = :productId',
      { imageId, productId },
    );
    if (!image) {
      res.status(404).json({ error: 'Foto não encontrada.' });
      return;
    }
    await query('DELETE FROM product_images WHERE id = :imageId', { imageId });
    await removeProductImage(image.image_url);
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao remover foto:', error);
    res.status(500).json({ error: 'Não foi possível remover a foto.' });
  }
});
