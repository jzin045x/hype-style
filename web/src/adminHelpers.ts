import type { ViewStyle } from 'react-native';
import type { Banner, BannerInput, SiteAsset, SiteConfigData } from './api.ts';
import { MAPA_TEXTOS_HOME } from './content-defaults.ts';

/** Estilo da posição definida no Admin; vazio mantém o layout original. */
export function posicaoLogo(asset: SiteAsset | undefined, altura = 46): ViewStyle {
  if (!asset?.positioned) return {};
  return {
    position: 'absolute',
    // O editor salva o centro da caixa; o calc reproduz o translate(-50%, -50%) dele.
    left: `calc(${asset.posX}% - ${asset.widthPct / 2}%)`,
    top: `${asset.posY}%`,
    width: `${asset.widthPct}%`,
    height: altura,
    marginTop: -altura / 2,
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

export interface BannerFormState {
  title: string;
  subtitle: string;
  imageUrl: string;
  linkTo: string;
  slot: string;
  sortOrder: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
}

export const bannerVazio: BannerFormState = {
  title: '', subtitle: '', imageUrl: '', linkTo: '', slot: 'home',
  sortOrder: '0', startsAt: '', endsAt: '', active: false,
};

export function bannerInputDoFormulario(form: BannerFormState): BannerInput {
  return {
    slot: form.slot.trim() || 'home',
    title: form.title.trim(),
    subtitle: form.subtitle.trim(),
    imageUrl: form.imageUrl.trim(),
    linkTo: form.linkTo.trim(),
    active: form.active,
    startsAt: form.startsAt.trim() || null,
    endsAt: form.endsAt.trim() || null,
    sortOrder: Number(form.sortOrder) || 0,
  };
}

export function formularioDeBanner(banner: Banner): BannerFormState {
  return {
    title: banner.title, subtitle: banner.subtitle, imageUrl: banner.imageUrl,
    linkTo: banner.linkTo, slot: banner.slot, sortOrder: String(banner.sortOrder),
    startsAt: banner.startsAt ?? '', endsAt: banner.endsAt ?? '', active: banner.active,
  };
}
