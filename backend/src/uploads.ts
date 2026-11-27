import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
// Pasta única, fora de web/public: evita o EBUSY do Vite ao escrever arquivos.
export const uploadsDir = path.resolve(currentDir, '../../uploads');
export const productsUploadDir = path.join(uploadsDir, 'produtos');
export const siteUploadDir = path.join(uploadsDir, 'site');

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

export function safeExtension(fileName: string): string | null {
  const ext = path.extname(fileName).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext) ? ext : null;
}

/** Salva a imagem com nome exclusivo e devolve a URL pública servida pelo Express/Vite. */
export async function saveProductImage(fileName: string, buffer: Buffer): Promise<string> {
  const ext = safeExtension(fileName) ?? '.jpg';
  const storedName = `imp-${randomBytes(6).toString('hex')}${ext}`;
  await fs.mkdir(productsUploadDir, { recursive: true });
  await fs.writeFile(path.join(productsUploadDir, storedName), buffer);
  return `/uploads/produtos/${storedName}`;
}

/** Logo customizado pelo admin. Nome gerado: o arquivo enviado nunca define o caminho. */
export async function saveSiteImage(fileName: string, buffer: Buffer): Promise<string> {
  const ext = safeExtension(fileName) ?? '.png';
  const storedName = `site-${randomBytes(6).toString('hex')}${ext}`;
  await fs.mkdir(siteUploadDir, { recursive: true });
  await fs.writeFile(path.join(siteUploadDir, storedName), buffer);
  return `/uploads/site/${storedName}`;
}

export async function removeSiteImage(imageUrl: string): Promise<void> {
  if (!imageUrl.startsWith('/uploads/site/')) return;
  const storedName = path.basename(imageUrl);
  if (!storedName.startsWith('site-')) return;
  await fs.unlink(path.join(siteUploadDir, storedName)).catch(() => undefined);
}

/** Caminho em disco de uma foto já salva (usado pelo OCR durante a importação). */
export function productImagePath(imageUrl: string): string | null {
  if (!imageUrl.startsWith('/uploads/produtos/')) return null;
  const storedName = path.basename(imageUrl);
  if (!storedName.startsWith('imp-')) return null;
  return path.join(productsUploadDir, storedName);
}

export async function removeProductImage(imageUrl: string): Promise<void> {
  const filePath = productImagePath(imageUrl);
  if (!filePath) return;
  await fs.unlink(filePath).catch(() => undefined);
}
