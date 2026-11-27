import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../../config.js';
import { query } from '../../db.js';
import { validarBufferImagem, type MimeImagem } from '../../utils/image.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const storageDir = config.hypeFind.storageDir || path.resolve(currentDir, '../../../../private/hype-find');

export interface HypeFindImageRow {
  id: number;
  user_id: number;
  storage_key: string;
  original_name: string | null;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  width: number | null;
  height: number | null;
  created_at: string;
  expires_at: string | null;
  deleted_at: string | null;
  deleted_reason: string | null;
}

export function hypeFindStorageDir(): string {
  return storageDir;
}

function extPorMime(mime: MimeImagem): string {
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  return '.jpg';
}

function nomeSeguro(nome: string | undefined): string | null {
  if (!nome) return null;
  const base = path.basename(nome).replace(/[^\w.\- ]+/g, '').trim();
  return base ? base.slice(0, 180) : null;
}

export function caminhoPrivado(storageKey: string): string {
  if (!storageKey || storageKey.includes('..') || storageKey.includes('\\') || storageKey.startsWith('/')) {
    throw new Error('Chave de armazenamento inválida.');
  }
  const alvo = path.resolve(storageDir, storageKey);
  const raiz = path.resolve(storageDir);
  if (!alvo.startsWith(raiz + path.sep) && alvo !== raiz) throw new Error('Caminho de armazenamento inválido.');
  return alvo;
}

export async function salvarImagemPrivada(input: {
  userId: number;
  buffer: Buffer;
  mimeDeclarado?: string;
  originalName?: string;
  sourceType?: 'upload' | 'camera';
}): Promise<{ image: HypeFindImageRow; sha256: string; mime: MimeImagem }> {
  const maxBytes = config.hypeFind.imageMaxMb * 1_000_000;
  const validacao = validarBufferImagem(input.buffer, input.mimeDeclarado, { maxBytes });
  if (!validacao.ok || !validacao.mime || !validacao.bytes) {
    const erro = new Error(validacao.erro || 'Imagem inválida.');
    (erro as Error & { code?: string; status?: number }).code = validacao.codigo || 'invalid_image';
    (erro as Error & { status?: number }).status = validacao.codigo === 'invalid_size' ? 413 : (validacao.codigo === 'invalid_type' || validacao.codigo === 'invalid_header' ? 415 : 400);
    throw erro;
  }

  if (validacao.mime === 'application/pdf') {
    const erro = new Error('Formato inválido. Use PNG, JPG/JPEG ou WebP.');
    (erro as Error & { code?: string; status?: number }).code = 'invalid_type';
    (erro as Error & { status?: number }).status = 415;
    throw erro;
  }
  const mime = validacao.mime;
  const bytes = validacao.bytes;
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const agora = new Date();
  const ano = String(agora.getUTCFullYear());
  const mes = String(agora.getUTCMonth() + 1).padStart(2, '0');
  const chave = `${ano}/${mes}/${Date.now()}-${randomBytes(8).toString('hex')}${extPorMime(mime)}`;
  const destino = caminhoPrivado(chave);
  await fs.mkdir(path.dirname(destino), { recursive: true });
  await fs.writeFile(destino, bytes, { flag: 'wx' });

  const ttlDias = config.hypeFind.imageTtlDays;
  const expiresAt = new Date(Date.now() + ttlDias * 24 * 60 * 60 * 1000);

  await query(
    `INSERT INTO hype_find_images
      (user_id, storage_key, original_name, mime_type, size_bytes, sha256, expires_at)
     VALUES (:userId, :storageKey, :originalName, :mimeType, :sizeBytes, :sha256, :expiresAt)`,
    {
      userId: input.userId,
      storageKey: chave,
      originalName: nomeSeguro(input.originalName),
      mimeType: mime,
      sizeBytes: bytes.length,
      sha256,
      expiresAt,
    },
  );

  const linhas = await query<HypeFindImageRow[]>(
    'SELECT * FROM hype_find_images WHERE storage_key = :storageKey LIMIT 1',
    { storageKey: chave },
  );
  const image = linhas[0];
  if (!image) throw new Error('Não foi possível registrar a imagem.');
  return { image, sha256, mime };
}

export async function obterImagemPrivada(imageId: number): Promise<HypeFindImageRow | null> {
  const linhas = await query<HypeFindImageRow[]>(
    'SELECT * FROM hype_find_images WHERE id = :id LIMIT 1',
    { id: imageId },
  );
  return linhas[0] ?? null;
}

export async function lerImagemPrivada(image: HypeFindImageRow): Promise<Buffer> {
  const arquivo = caminhoPrivado(image.storage_key);
  return fs.readFile(arquivo);
}

export async function marcarImagemRemovida(imageId: number, motivo: string): Promise<void> {
  await query(
    'UPDATE hype_find_images SET deleted_at = NOW(), deleted_reason = :motivo WHERE id = :id AND deleted_at IS NULL',
    { id: imageId, motivo },
  );
}

export async function limparImagensExpiradas(limite = 100): Promise<{ deleted: number; freedBytes: number }> {
  const expiradas = await query<HypeFindImageRow[]>(
    `SELECT * FROM hype_find_images
     WHERE deleted_at IS NULL AND expires_at IS NOT NULL AND expires_at < NOW()
     ORDER BY expires_at ASC LIMIT :limite`,
    { limite },
  );
  let deleted = 0;
  let freedBytes = 0;
  for (const img of expiradas) {
    try {
      const arquivo = caminhoPrivado(img.storage_key);
      const stat = await fs.stat(arquivo).catch(() => null);
      if (stat) freedBytes += stat.size;
      await fs.unlink(arquivo).catch(() => undefined);
      await marcarImagemRemovida(Number(img.id), 'expired');
      deleted += 1;
    } catch {
      // falha isolada não bloqueia limpeza das demais
    }
  }
  return { deleted, freedBytes };
}