/**
 * Valida arquivos enviados como data URL pelo cabeçalho real dos bytes.
 * Usado tanto pelo comprovante de doador quanto pelo HYPE FIND; PDF só é
 * aceito quando explicitamente permitido.
 */
export function arquivoValido(dataUrl: string, permitirPdf = false): boolean {
  const separador = dataUrl.indexOf(',');
  if (separador < 0) return false;
  const mime = dataUrl.slice(0, separador).match(/^data:([^;]+);base64$/)?.[1];
  if (!mime) return false;
  const bytes = Buffer.from(dataUrl.slice(separador + 1), 'base64');
  return bufferImagemValido(bytes, mime, { permitirPdf, maxBytes: 1_500_000 });
}

export type MimeImagem = 'image/png' | 'image/jpeg' | 'image/webp';
export type MimeArquivoPermitido = MimeImagem | 'application/pdf';

export interface ValidacaoImagem {
  ok: boolean;
  mime?: MimeArquivoPermitido;
  bytes?: Buffer;
  tamanho?: number;
  erro?: string;
  codigo?: 'invalid_type' | 'invalid_size' | 'invalid_header' | 'invalid_data';
}

const MAGICOS: Array<{ mime: MimeImagem; confere: (b: Buffer) => boolean }> = [
  { mime: 'image/png', confere: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: 'image/jpeg', confere: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/webp', confere: (b) => b.length >= 12 && b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' },
];

export function mimeImagemPorBuffer(bytes: Buffer): MimeImagem | null {
  return MAGICOS.find((item) => item.confere(bytes))?.mime ?? null;
}

function ehPdf(bytes: Buffer): boolean {
  return bytes.length >= 4 && bytes.subarray(0, 4).toString() === '%PDF';
}

export function bufferImagemValido(
  bytes: Buffer,
  mimeDeclarado: string | undefined,
  opts: { permitirPdf?: boolean; maxBytes?: number } = {},
): boolean {
  return validarBufferImagem(bytes, mimeDeclarado, opts).ok;
}

export function validarBufferImagem(
  bytes: Buffer,
  mimeDeclarado: string | undefined,
  opts: { permitirPdf?: boolean; maxBytes?: number } = {},
): ValidacaoImagem {
  const maxBytes = opts.maxBytes ?? 1_500_000;
  if (!bytes || bytes.length < 100) return { ok: false, erro: 'Arquivo de imagem inválido ou vazio.', codigo: 'invalid_size' };
  if (bytes.length > maxBytes) {
    const mb = Math.max(1, Math.round(maxBytes / 1_000_000));
    return { ok: false, erro: `A imagem deve ter até ${mb} MB.`, codigo: 'invalid_size' };
  }

  const mimeReal = mimeImagemPorBuffer(bytes);
  if (mimeReal) {
    const mimeNormalizado = mimeDeclarado === 'image/jpg' ? 'image/jpeg' : mimeDeclarado;
    if (mimeNormalizado && mimeNormalizado !== mimeReal) {
      return { ok: false, erro: 'O conteúdo do arquivo não corresponde ao formato informado.', codigo: 'invalid_header' };
    }
    return { ok: true, mime: mimeReal, bytes, tamanho: bytes.length };
  }

  if (ehPdf(bytes)) {
    if (!opts.permitirPdf) {
      return { ok: false, erro: 'PDF não é aceito neste campo.', codigo: 'invalid_type' };
    }
    const mimeNormalizado = mimeDeclarado === 'image/jpg' ? 'image/jpeg' : mimeDeclarado;
    if (mimeNormalizado && mimeNormalizado !== 'application/pdf') {
      return { ok: false, erro: 'O conteúdo do arquivo não corresponde ao formato informado.', codigo: 'invalid_header' };
    }
    return { ok: true, mime: 'application/pdf', bytes, tamanho: bytes.length };
  }

  return { ok: false, erro: 'Formato inválido. Use PNG, JPG/JPEG ou WebP.', codigo: 'invalid_header' };
}

export function lerDataUrlImagem(dataUrl: string, maxBytes = 1_500_000): ValidacaoImagem {
  if (typeof dataUrl !== 'string') return { ok: false, erro: 'Imagem inválida.', codigo: 'invalid_data' };
  const separador = dataUrl.indexOf(',');
  if (separador < 0) return { ok: false, erro: 'Imagem inválida.', codigo: 'invalid_data' };
  const mime = dataUrl.slice(0, separador).match(/^data:([^;]+);base64$/)?.[1];
  if (!mime) return { ok: false, erro: 'Imagem inválida.', codigo: 'invalid_data' };
  try {
    const bytes = Buffer.from(dataUrl.slice(separador + 1), 'base64');
    return validarBufferImagem(bytes, mime, { maxBytes });
  } catch {
    return { ok: false, erro: 'Imagem inválida.', codigo: 'invalid_data' };
  }
}
