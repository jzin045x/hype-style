/**
 * Converte a cor dominante de uma foto em um nome da paleta usada pelo
 * backend. Nada é enviado para serviços externos: a leitura acontece no
 * próprio navegador, sobre uma miniatura 32×32 da imagem.
 */

const PALETA: Array<{ nome: string; r: number; g: number; b: number }> = [
  { nome: 'Preto', r: 22, g: 22, b: 24 },
  { nome: 'Branco', r: 245, g: 246, b: 248 },
  { nome: 'Cinza', r: 128, g: 132, b: 138 },
  { nome: 'Azul', r: 37, g: 99, b: 235 },
  { nome: 'Vermelho', r: 220, g: 38, b: 38 },
  { nome: 'Verde', r: 22, g: 163, b: 74 },
  { nome: 'Amarelo', r: 250, g: 204, b: 21 },
  { nome: 'Laranja', r: 249, g: 115, b: 22 },
  { nome: 'Rosa', r: 236, g: 72, b: 153 },
  { nome: 'Roxo', r: 147, g: 51, b: 234 },
  { nome: 'Marrom', r: 120, g: 83, b: 45 },
  { nome: 'Bege', r: 226, g: 205, b: 175 },
];

/** Distância ponderada no espaço RGB (mais estável que soma simples). */
export function nomeCorPorRgb(r: number, g: number, b: number): string {
  let escolhida = PALETA[0].nome;
  let menor = Number.POSITIVE_INFINITY;
  for (const cor of PALETA) {
    const media = (r + cor.r) / 2;
    const dr = r - cor.r;
    const dg = g - cor.g;
    const db = b - cor.b;
    const distancia = Math.sqrt(
      (2 + media / 256) * dr * dr + 4 * dg * dg + (2 + (255 - media) / 256) * db * db,
    );
    if (distancia < menor) {
      menor = distancia;
      escolhida = cor.nome;
    }
  }
  return escolhida;
}

export function corDominante(dataUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const imagem = document.createElement('img');
    imagem.onload = () => {
      try {
        const tela = document.createElement('canvas');
        tela.width = 32;
        tela.height = 32;
        const contexto = tela.getContext('2d');
        if (!contexto) {
          resolve(null);
          return;
        }
        contexto.drawImage(imagem, 0, 0, 32, 32);
        const pixels = contexto.getImageData(0, 0, 32, 32).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let total = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i + 3] < 128) continue;
          r += pixels[i];
          g += pixels[i + 1];
          b += pixels[i + 2];
          total += 1;
        }
        resolve(total ? nomeCorPorRgb(Math.round(r / total), Math.round(g / total), Math.round(b / total)) : null);
      } catch {
        resolve(null);
      }
    };
    imagem.onerror = () => resolve(null);
    imagem.src = dataUrl;
  });
}
