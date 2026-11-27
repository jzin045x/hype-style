import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type SiteAsset } from './api';
import { TEXTOS_PADRAO, type ChaveTexto } from './content-defaults';

interface ContentContextValue {
  texts: Record<string, string>;
  assets: SiteAsset[];
  text: (chave: ChaveTexto | string) => string;
  asset: (slot: string) => SiteAsset | undefined;
  reload: () => Promise<void>;
}

const ContentContext = createContext<ContentContextValue | null>(null);

/** Avisa a aba atual e as outras abas de que o admin alterou textos ou imagens do site. */
export const CHAVE_VERSAO_CONTEUDO = 'hypestyle_conteudo_versao';
export const EVENTO_CONTEUDO = 'hs-conteudo-atualizado';

export function notificarConteudoAlterado(): void {
  window.dispatchEvent(new Event(EVENTO_CONTEUDO));
  try {
    localStorage.setItem(CHAVE_VERSAO_CONTEUDO, String(Date.now()));
  } catch {
    /* armazenamento indisponível: o evento local ainda atualiza a aba atual */
  }
}

const SLOTS_POSICIONAVEIS = [
  { slot: 'categorias-lobo', atributo: 'data-hs-custom-categorias', prefixo: '--hs-cat' },
  { slot: 'marcas-lobo', atributo: 'data-hs-custom-marcas', prefixo: '--hs-marcas' },
] as const;

export function ContentProvider({ children }: { children: ReactNode }) {
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [assets, setAssets] = useState<SiteAsset[]>([]);

  const reload = useCallback(async () => {
    try {
      const dados = await api.content();
      setTexts(dados.texts ?? {});
      setAssets(dados.assets ?? []);
    } catch {
      // Sem backend, o site continua com os textos e logos originais.
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  // Atualiza sem F5: evento na aba atual e storage nas outras abas.
  useEffect(() => {
    const aoAlterar = (evento: StorageEvent) => {
      if (evento.key === CHAVE_VERSAO_CONTEUDO) void reload();
    };
    const aoNotificar = () => { void reload(); };
    window.addEventListener('storage', aoAlterar);
    window.addEventListener(EVENTO_CONTEUDO, aoNotificar);
    return () => {
      window.removeEventListener('storage', aoAlterar);
      window.removeEventListener(EVENTO_CONTEUDO, aoNotificar);
    };
  }, [reload]);

  // Aplica as imagens e posições escolhidas no painel sem alterar o CSS padrão.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    SLOTS_POSICIONAVEIS.forEach(({ slot, atributo, prefixo }) => {
      const ativo = assets.find((item) => item.slot === slot && item.visible !== false);
      if (ativo?.imageUrl) {
        root.style.setProperty(`${prefixo}-imagem`, `url("${ativo.imageUrl}")`);
      } else {
        root.style.removeProperty(`${prefixo}-imagem`);
      }
      // A posição antiga (50/50/40) dos lobos é o padrão original,
      // não uma personalização feita no painel.
      const posicaoPadrao =
        !ativo?.imageUrl &&
        ativo?.posX === 50 &&
        ativo?.posY === 50 &&
        ativo?.widthPct === 40;
      if (ativo?.positioned && !posicaoPadrao) {
        root.setAttribute(atributo, '1');
        root.style.setProperty(`${prefixo}-top`, `${ativo.posY}%`);
        root.style.setProperty(`${prefixo}-left`, `${ativo.posX}%`);
        root.style.setProperty(`${prefixo}-width`, `${ativo.widthPct}%`);
      } else {
        root.removeAttribute(atributo);
        root.style.removeProperty(`${prefixo}-top`);
        root.style.removeProperty(`${prefixo}-left`);
        root.style.removeProperty(`${prefixo}-width`);
      }
    });
  }, [assets]);

  const text = useCallback((chave: ChaveTexto | string) => texts[chave] ?? TEXTOS_PADRAO[chave as ChaveTexto] ?? '', [texts]);
  const asset = useCallback((slot: string) => assets.find((item) => item.slot === slot), [assets]);

  const valor = useMemo(() => ({ texts, assets, text, asset, reload }), [texts, assets, text, asset, reload]);
  return <ContentContext.Provider value={valor}>{children}</ContentContext.Provider>;
}

export function useContent(): ContentContextValue {
  const contexto = useContext(ContentContext);
  if (!contexto) throw new Error('useContent precisa estar dentro de ContentProvider.');
  return contexto;
}
