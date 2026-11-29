import type { SiteAsset, SiteConfigData } from './api.ts';
import { MAPA_TEXTOS_HOME } from './content-defaults.ts';

/** Estilo da posição definida no Admin; vazio mantém o layout original. */
export function posicaoLogo(asset: SiteAsset | undefined): Record<string, string> {
  if (!asset?.positioned) return {};
  return {
    left: `${asset.posX}%`,
    top: `${asset.posY}%`,
    width: `${asset.widthPct}%`,
  };
}

/** Textos das seções da Home que a Central deve gravar também em site_content. */
export function textosDaHome(config: SiteConfigData): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const secao of config.homeSections ?? []) {
    const mapa = MAPA_TEXTOS_HOME[secao.id];
    if (!mapa) continue;
    for (const [campo, chave] of Object.entries(mapa)) {
      const valor = secao.content?.[campo];
      if (typeof valor === 'string' && valor.trim()) resultado[chave] = valor;
    }
  }
  return resultado;
}

export function linkBannerValido(valor: string): boolean {
  return !valor || /^\/(?!\/)[^\s\u0000-\u001F\u007F\\]*$/.test(valor);
}
