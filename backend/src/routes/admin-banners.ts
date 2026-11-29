import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import type { RowDataPacket } from 'mysql2';
import { query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { garantirTabelaBanners } from '../banners-schema.js';
import { safeExtension, saveSiteImage } from '../uploads.js';
import { bannerSchema, bannerStatusSchema, dataSql, paraBanner, type BannerRow } from './banners.js';

export const adminBannersRouter = Router();
adminBannersRouter.use(requireAdmin);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

const idValido = (valor: string) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
};

adminBannersRouter.get('/banners', async (_req, res) => {
  try {
    await garantirTabelaBanners();
    const banners = await query<BannerRow[]>(
      `SELECT id, slot, title, subtitle, image_url, link_to, active,
        DATE_FORMAT(starts_at, '%Y-%m-%d %H:%i:%s') AS starts_at,
        DATE_FORMAT(ends_at, '%Y-%m-%d %H:%i:%s') AS ends_at, sort_order
       FROM banners ORDER BY sort_order ASC, id ASC`,
    );
    res.json(banners.map(paraBanner));
  } catch (error) {
    console.error('Erro ao listar banners no admin:', error);
    res.status(500).json({ error: 'Não foi possível carregar os banners.' });
  }
});

adminBannersRouter.post('/banners', async (req, res) => {
  try {
    const data = bannerSchema.parse(req.body);
    await garantirTabelaBanners();
    const result = await query<{ insertId: number }>(
      `INSERT INTO banners (slot, title, subtitle, image_url, link_to, active, starts_at, ends_at, sort_order)
       VALUES (:slot, :title, :subtitle, :imageUrl, :linkTo, :active, :startsAt, :endsAt, :sortOrder)`,
      {
        ...data,
        active: data.active ? 1 : 0,
        startsAt: dataSql(data.startsAt),
        endsAt: dataSql(data.endsAt),
      },
    );
    res.status(201).json({ id: result.insertId, ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao criar banner:', error);
    res.status(500).json({ error: 'Não foi possível criar o banner.' });
  }
});

adminBannersRouter.put('/banners/:id', async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  try {
    const data = bannerSchema.parse(req.body);
    await garantirTabelaBanners();
    const atual = await query<BannerRow[]>('SELECT * FROM banners WHERE id = :id', { id });
    if (!atual.length) {
      res.status(404).json({ error: 'Banner não encontrado.' });
      return;
    }
    await query(
      `UPDATE banners SET slot = :slot, title = :title, subtitle = :subtitle, image_url = :imageUrl,
        link_to = :linkTo, active = :active, starts_at = :startsAt, ends_at = :endsAt, sort_order = :sortOrder
       WHERE id = :id`,
      {
        ...data, id,
        active: data.active ? 1 : 0,
        startsAt: dataSql(data.startsAt),
        endsAt: dataSql(data.endsAt),
      },
    );
    // shortcut: imagens não são apagadas; o mesmo arquivo pode ser usado por outro banner ou slot.
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao editar banner:', error);
    res.status(500).json({ error: 'Não foi possível editar o banner.' });
  }
});

adminBannersRouter.patch('/banners/:id/status', async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  try {
    const { active } = bannerStatusSchema.parse(req.body);
    const result = await query<{ affectedRows: number }>('UPDATE banners SET active = :active WHERE id = :id', {
      id, active: active ? 1 : 0,
    });
    if (!result.affectedRows) {
      res.status(404).json({ error: 'Banner não encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }
    console.error('Erro ao alterar status do banner:', error);
    res.status(500).json({ error: 'Não foi possível alterar o status.' });
  }
});

adminBannersRouter.delete('/banners/:id', async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  try {
    const atual = await query<BannerRow[]>('SELECT image_url FROM banners WHERE id = :id', { id });
    if (!atual.length) {
      res.status(404).json({ error: 'Banner não encontrado.' });
      return;
    }
    await query('DELETE FROM banners WHERE id = :id', { id });
    res.json({ ok: true });
  } catch (error) {
    console.error('Erro ao excluir banner:', error);
    res.status(500).json({ error: 'Não foi possível excluir o banner.' });
  }
});

adminBannersRouter.post('/banners/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Envie uma imagem.' });
      return;
    }
    if (!safeExtension(req.file.originalname)) {
      res.status(400).json({ error: 'Use JPG, PNG, WebP ou GIF.' });
      return;
    }
    const url = await saveSiteImage(req.file.originalname, req.file.buffer);
    res.status(201).json({ imageUrl: url });
  } catch (error) {
    console.error('Erro ao enviar imagem do banner:', error);
    res.status(500).json({ error: 'Não foi possível enviar a imagem.' });
  }
});
