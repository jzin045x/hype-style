import { Router } from 'express';
import { z } from 'zod';
import type { RowDataPacket } from 'mysql2';
import { query } from '../db.js';
import { garantirTabelaBanners } from '../banners-schema.js';

const linkValido = (v: string) => !v || /^\/(?!\/)[^\s\u0000-\u001F\u007F\\]*$/.test(v);
const imagemValida = (v: string) => !v || /^\/uploads\/[a-zA-Z0-9/_.-]+$/.test(v) || /^https:\/\//.test(v);

export const bannerSchema = z.object({
  slot: z.string().trim().regex(/^[a-z0-9_-]{1,40}$/).default('home'),
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(255).default(''),
  imageUrl: z.string().trim().max(255).default('').refine(imagemValida, 'Use /uploads/... ou https://'),
  linkTo: z.string().trim().max(255).default('').refine(linkValido, 'O link deve ser uma rota interna'),
  active: z.boolean().default(false),
  startsAt: z.string().max(30).nullable().optional(),
  endsAt: z.string().max(30).nullable().optional(),
  sortOrder: z.number().int().default(0),
});
export const bannerStatusSchema = z.object({ active: z.boolean() });

export function dataSql(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const texto = valor.trim().replace('T', ' ');
  return /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}(:\d{2})?)?$/.test(texto)
    ? (texto.length === 10 ? `${texto} 00:00:00` : texto.length === 16 ? `${texto}:00` : texto)
    : null;
}

export type BannerRow = RowDataPacket & {
  id: number; slot: string; title: string; subtitle: string; image_url: string; link_to: string;
  active: number; starts_at: string | null; ends_at: string | null; sort_order: number;
};

export function paraBanner(r: BannerRow) {
  return {
    id: Number(r.id), slot: r.slot, title: r.title, subtitle: r.subtitle,
    imageUrl: r.image_url, linkTo: r.link_to, active: Boolean(r.active),
    startsAt: r.starts_at, endsAt: r.ends_at, sortOrder: Number(r.sort_order),
  };
}

export const bannersRouter = Router();

/** Versão pública: somente banners ativos, dentro da janela de datas. */
bannersRouter.get('/banners', async (req, res) => {
  try {
    const slot = typeof req.query.slot === 'string' && /^[a-z0-9_-]{1,40}$/.test(req.query.slot)
      ? req.query.slot
      : 'home';
    const buscar = () => query<BannerRow[]>(
      `SELECT id, slot, title, subtitle, image_url, link_to, active, starts_at, ends_at, sort_order
       FROM banners
       WHERE active = 1 AND slot = :slot
         AND (starts_at IS NULL OR starts_at <= NOW())
         AND (ends_at IS NULL OR ends_at >= NOW())
       ORDER BY sort_order ASC, id ASC`,
      { slot },
    );
    let banners: BannerRow[];
    try {
      await garantirTabelaBanners();
      banners = await buscar();
    } catch (error) {
      if ((error as { code?: string }).code !== 'ER_NO_SUCH_TABLE') throw error;
      banners = await buscar();
    }
    res.json(banners.map(paraBanner));
  } catch (error) {
    console.error('Erro ao listar banners:', error);
    res.status(500).json({ error: 'Não foi possível carregar os banners.' });
  }
});
