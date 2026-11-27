// Leitura de texto das imagens usando o OCR nativo do Windows.
// É um complemento: se o OCR não estiver disponível, a importação segue apenas com o nome do arquivo.

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const ocrScript = path.resolve(currentDir, '../scripts/ocr.ps1');

function runOcr(script: string, manifest: string, timeout: number): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-Manifest', manifest],
      { timeout, maxBuffer: 8 * 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        if (error && !stdout) {
          reject(error);
          return;
        }
        if (stderr && !stdout) {
          console.warn('[ocr] aviso:', stderr.trim().slice(0, 400));
        }
        resolve(stdout);
      },
    );
  });
}

/** Devolve um texto por imagem, na mesma ordem dos caminhos recebidos. */
export async function recognizeTexts(imagePaths: string[]): Promise<string[]> {
  const texts = imagePaths.map(() => '');
  if (!imagePaths.length || process.platform !== 'win32') return texts;

  let manifest = '';
  try {
    manifest = path.join(os.tmpdir(), `hypestyle-ocr-${Date.now()}-${Math.random().toString(16).slice(2)}.txt`);
    await fs.writeFile(manifest, imagePaths.join('\n'), 'utf8');

    const timeout = Math.max(60_000, imagePaths.length * 20_000);
    const stdout = (await runOcr(ocrScript, manifest, timeout)).replace(/^\uFEFF/, '');
    if (stdout.trim() === 'OCR_UNAVAILABLE') {
      console.warn('[ocr] OCR do Windows indisponível; usando apenas o nome dos arquivos.');
      return texts;
    }

    for (const line of stdout.split(/\r?\n/)) {
      const separator = line.indexOf('\t');
      if (separator < 0) continue;
      const index = Number(line.slice(0, separator));
      if (Number.isInteger(index) && index >= 0 && index < texts.length) {
        texts[index] = line.slice(separator + 1).trim();
      }
    }
  } catch (error) {
    console.warn('[ocr] não foi possível ler o texto das imagens:', (error as Error).message);
  } finally {
    if (manifest) await fs.unlink(manifest).catch(() => undefined);
  }

  return texts;
}
