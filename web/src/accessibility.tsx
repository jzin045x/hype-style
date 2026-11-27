import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocation } from 'react-router-dom';
import { C } from './theme';

const STORAGE_KEY = 'hypestyle_acessibilidade';

type NivelTexto = 0 | 1 | 2;
type Espacamento = 0 | 1 | 2;

type Preferencias = {
  // Recursos já existentes (mantidos)
  nivelTexto: NivelTexto;
  altoContraste: boolean;
  reduzirAnimacoes: boolean;
  // Novos recursos
  leituraVoz: boolean;
  navegacaoTeclado: boolean;
  fonteDislexia: boolean;
  espacamento: Espacamento;
  cursorAmpliado: boolean;
  destacarLinks: boolean;
  descricaoImagens: boolean;
  botoesMaiores: boolean;
  contrasteReforçado: boolean;
};

const PADRAO: Preferencias = {
  nivelTexto: 0,
  altoContraste: false,
  reduzirAnimacoes: false,
  leituraVoz: false,
  navegacaoTeclado: false,
  fonteDislexia: false,
  espacamento: 0,
  cursorAmpliado: false,
  destacarLinks: false,
  descricaoImagens: false,
  botoesMaiores: false,
  contrasteReforçado: false,
};

const TUDO: Preferencias = {
  nivelTexto: 2,
  altoContraste: true,
  reduzirAnimacoes: true,
  leituraVoz: true,
  navegacaoTeclado: true,
  fonteDislexia: true,
  espacamento: 2,
  cursorAmpliado: true,
  destacarLinks: true,
  descricaoImagens: true,
  botoesMaiores: true,
  contrasteReforçado: true,
};

interface AcessibilidadeContextValue extends Preferencias {
  setNivelTexto: (nivel: NivelTexto) => void;
  setAltoContraste: (valor: boolean) => void;
  setReduzirAnimacoes: (valor: boolean) => void;
  setLeituraVoz: (valor: boolean) => void;
  setNavegacaoTeclado: (valor: boolean) => void;
  setFonteDislexia: (valor: boolean) => void;
  setEspacamento: (nivel: Espacamento) => void;
  setCursorAmpliado: (valor: boolean) => void;
  setDestacarLinks: (valor: boolean) => void;
  setDescricaoImagens: (valor: boolean) => void;
  setBotoesMaiores: (valor: boolean) => void;
  setContrasteReforçado: (valor: boolean) => void;
  ativarTudo: () => void;
  restaurar: () => void;
  alternarTudo: () => void;
  lerPagina: () => void;
  lerDescricoesImagens: () => void;
  pararLeitura: () => void;
  falando: boolean;
}

const AcessibilidadeContext = createContext<AcessibilidadeContextValue | null>(null);

function lerPreferencias(): Preferencias {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (salvo) {
      const dados = JSON.parse(salvo) as Partial<Preferencias> & { textoMaior?: boolean };
      const nivel = dados.nivelTexto === 1 || dados.nivelTexto === 2
        ? dados.nivelTexto
        : (dados.textoMaior ? 1 : 0);
      const espacamento = dados.espacamento === 1 || dados.espacamento === 2 ? dados.espacamento : 0;
      return {
        nivelTexto: nivel,
        altoContraste: Boolean(dados.altoContraste),
        reduzirAnimacoes: Boolean(dados.reduzirAnimacoes),
        leituraVoz: Boolean(dados.leituraVoz),
        navegacaoTeclado: Boolean(dados.navegacaoTeclado),
        fonteDislexia: Boolean(dados.fonteDislexia),
        espacamento,
        cursorAmpliado: Boolean(dados.cursorAmpliado),
        destacarLinks: Boolean(dados.destacarLinks),
        descricaoImagens: Boolean(dados.descricaoImagens),
        botoesMaiores: Boolean(dados.botoesMaiores),
        contrasteReforçado: Boolean(dados.contrasteReforçado),
      };
    }
  } catch { /* ignore */ }
  return PADRAO;
}

function temAlgumRecurso(p: Preferencias): boolean {
  return p.nivelTexto > 0 || p.espacamento > 0 || Boolean(
    p.altoContraste || p.reduzirAnimacoes || p.leituraVoz ||
    p.navegacaoTeclado || p.fonteDislexia || p.cursorAmpliado || p.destacarLinks ||
    p.descricaoImagens || p.botoesMaiores || p.contrasteReforçado,
  );
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [preferencias, setPreferencias] = useState<Preferencias>(lerPreferencias);
  const [falando, setFalando] = useState(false);
  const anunciarRef = useRef<(mensagem: string) => void>(() => undefined);
  const location = useLocation();

  // Região aria-live para avisos de leitura de tela.
  useEffect(() => {
    const regiao = document.createElement('div');
    regiao.setAttribute('aria-live', 'polite');
    regiao.setAttribute('role', 'status');
    regiao.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;';
    document.body.appendChild(regiao);
    anunciarRef.current = (mensagem: string) => { regiao.textContent = mensagem; };
    return () => { regiao.remove(); };
  }, []);

  // Marcadores CSS e persistência entre páginas.
  useEffect(() => {
    const marcadores: string[] = [];
    if (preferencias.nivelTexto >= 1) marcadores.push('texto-maior');
    if (preferencias.nivelTexto === 2) marcadores.push('texto-maior-2');
    if (preferencias.altoContraste) marcadores.push('alto-contraste');
    if (preferencias.reduzirAnimacoes) marcadores.push('sem-animacao');
    if (preferencias.leituraVoz) marcadores.push('leitura-voz');
    if (preferencias.navegacaoTeclado) marcadores.push('navegacao-teclado');
    if (preferencias.fonteDislexia) marcadores.push('fonte-dislexia');
    if (preferencias.espacamento >= 1) marcadores.push('espacamento-1');
    if (preferencias.espacamento === 2) marcadores.push('espacamento-2');
    if (preferencias.cursorAmpliado) marcadores.push('cursor-ampliado');
    if (preferencias.destacarLinks) marcadores.push('destacar-links');
    if (preferencias.descricaoImagens) marcadores.push('descricao-imagens');
    if (preferencias.botoesMaiores) marcadores.push('botoes-maiores');
    if (preferencias.contrasteReforçado) marcadores.push('contraste-reforcado');
    const root = document.documentElement;
    if (marcadores.length) root.dataset.acessibilidade = marcadores.join(' ');
    else delete root.dataset.acessibilidade;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferencias));
    } catch { /* ignore */ }
  }, [preferencias]);

  const pararLeitura = useCallback(() => {
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    setFalando(false);
    anunciarRef.current('Leitura interrompida.');
  }, []);

  const lerTexto = useCallback((texto: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      anunciarRef.current('Leitura em voz alta não disponível neste navegador.');
      return;
    }
    window.speechSynthesis.cancel();
    const partes = texto.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 80);
    if (!partes.length) return;
    partes.forEach((parte, indice) => {
      const fala = new SpeechSynthesisUtterance(parte.slice(0, 320));
      fala.lang = 'pt-BR';
      fala.rate = 0.95;
      fala.pitch = 1;
      if (indice === partes.length - 1) fala.onend = () => setFalando(false);
      window.speechSynthesis.speak(fala);
    });
    setFalando(true);
    anunciarRef.current('Leitura em voz alta iniciada.');
  }, []);

  // Fala só um trecho curto: usado quando o usuário arrasta o mouse sobre o texto.
  const falarTrecho = useCallback((texto: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const limpo = texto.replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!limpo) return;
    try {
      window.speechSynthesis.cancel();
      const fala = new SpeechSynthesisUtterance(limpo);
      fala.lang = 'pt-BR';
      fala.rate = 0.95;
      fala.pitch = 1;
      window.speechSynthesis.speak(fala);
    } catch { /* ignore */ }
  }, []);

  const lerPagina = useCallback(() => {
    const alvo = document.getElementById('conteudo-principal') || document.getElementById('root');
    const texto = (alvo?.innerText || alvo?.textContent || '').replace(/\s+/g, ' ').trim();
    if (!texto) { anunciarRef.current('Não há texto para ler nesta página.'); return; }
    lerTexto(texto.slice(0, 5000));
  }, [lerTexto]);

  useEffect(() => {
    if (!preferencias.leituraVoz) {
      try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
      setFalando(false);
    }
  }, [preferencias.leituraVoz]);

  // Leitura por apontamento: mouse pressionado no PC, toque no celular.
  useEffect(() => {
    if (!preferencias.leituraVoz) return;
    let pressionado = false;
    let ultimoTexto = '';
    let ultimaVez = 0;

    const textoEm = (x: number, y: number): string => {
      let elemento = document.elementFromPoint(x, y) as HTMLElement | null;
      while (elemento && elemento !== document.body) {
        if (elemento.tagName === 'INPUT' || elemento.tagName === 'TEXTAREA' || elemento.isContentEditable) return '';
        const rotulo = elemento.getAttribute('aria-label') || elemento.getAttribute('alt') || elemento.getAttribute('title');
        if (rotulo?.trim()) return rotulo.trim();
        const direto = Array.from(elemento.childNodes)
          .filter((no) => no.nodeType === Node.TEXT_NODE)
          .map((no) => no.textContent || '')
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (direto.length > 1) return direto;
        elemento = elemento.parentElement;
      }
      return '';
    };

    const lerNoPonto = (x: number, y: number) => {
      const agora = Date.now();
      if (agora - ultimaVez < 350) return;
      const texto = textoEm(x, y);
      if (!texto || texto === ultimoTexto) return;
      ultimoTexto = texto;
      ultimaVez = agora;
      falarTrecho(texto);
    };
    const aoDescer = (evento: MouseEvent) => {
      if (evento.button !== 0) return;
      pressionado = true;
      ultimoTexto = '';
      lerNoPonto(evento.clientX, evento.clientY);
    };
    const aoMover = (evento: MouseEvent) => {
      if (pressionado || evento.buttons === 1) lerNoPonto(evento.clientX, evento.clientY);
    };

    const pontoToque = (evento: TouchEvent) => {
      const toque = evento.touches[0] || evento.changedTouches[0];
      return toque ? { x: toque.clientX, y: toque.clientY } : null;
    };
    const aoToqueInicio = (evento: TouchEvent) => {
      const ponto = pontoToque(evento);
      if (!ponto) return;
      pressionado = true;
      ultimoTexto = '';
      lerNoPonto(ponto.x, ponto.y);
    };
    const aoToqueMover = (evento: TouchEvent) => {
      if (!pressionado) return;
      const ponto = pontoToque(evento);
      if (ponto) lerNoPonto(ponto.x, ponto.y);
    };
    const aoSubir = () => { pressionado = false; ultimoTexto = ''; };

    document.addEventListener('mousedown', aoDescer, true);
    document.addEventListener('mousemove', aoMover, true);
    document.addEventListener('touchstart', aoToqueInicio, { passive: true });
    document.addEventListener('touchmove', aoToqueMover, { passive: true });
    window.addEventListener('mouseup', aoSubir, true);
    window.addEventListener('touchend', aoSubir);
    window.addEventListener('touchcancel', aoSubir);
    window.addEventListener('blur', aoSubir);
    document.addEventListener('mouseleave', aoSubir);

    return () => {
      document.removeEventListener('mousedown', aoDescer, true);
      document.removeEventListener('mousemove', aoMover, true);
      document.removeEventListener('touchstart', aoToqueInicio);
      document.removeEventListener('touchmove', aoToqueMover);
      window.removeEventListener('mouseup', aoSubir, true);
      window.removeEventListener('touchend', aoSubir);
      window.removeEventListener('touchcancel', aoSubir);
      window.removeEventListener('blur', aoSubir);
      document.removeEventListener('mouseleave', aoSubir);
      try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    };
  }, [preferencias.leituraVoz, falarTrecho]);

  // Navegação por teclado: setas movem o foco, Enter/Espaço ativam controles.
  useEffect(() => {
    if (!preferencias.navegacaoTeclado) return;
    const aoTeclar = (evento: KeyboardEvent) => {
      const alvo = evento.target as HTMLElement | null;
      const editavel = Boolean(alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.isContentEditable));
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(evento.key) && !editavel) {
        const focaveis = Array.from(document.querySelectorAll<HTMLElement>('a[href], button, input, textarea, select, [tabindex="0"]'))
          .filter((elemento) => elemento.getClientRects().length > 0);
        if (!focaveis.length) return;
        const atual = focaveis.indexOf(document.activeElement as HTMLElement);
        const passo = evento.key === 'ArrowDown' || evento.key === 'ArrowRight' ? 1 : -1;
        const proximo = focaveis[(atual + passo + focaveis.length) % focaveis.length];
        evento.preventDefault();
        proximo.focus();
        anunciarRef.current(`Foco: ${(proximo.innerText || proximo.getAttribute('aria-label') || 'controle').trim().slice(0, 80)}`);
        return;
      }
      if ((evento.key === 'Enter' || evento.key === ' ') && alvo?.matches('div[tabindex="0"]')) {
        evento.preventDefault();
        alvo.click();
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [preferencias.navegacaoTeclado]);

  // Descrições já marcadas pelo modo "Descrição de imagens".
  const descricoesMarcadas = useCallback(() => Array
    .from(document.querySelectorAll<HTMLElement>('img[data-hs-desc="1"]'))
    .map((elemento) => elemento.getAttribute('aria-label') || elemento.getAttribute('alt') || '')
    .filter(Boolean), []);

  // Lê em voz alta a descrição de todas as imagens da página.
  // Se "Descrição de imagens" estiver desligada, liga automaticamente e espera a marcação.
  const lerDescricoesImagens = useCallback(() => {
    const ler = () => {
      const descricoes = descricoesMarcadas();
      if (!descricoes.length) {
        anunciarRef.current('Nenhuma imagem com descrição encontrada nesta página.');
        return;
      }
      lerTexto(`Descrições das imagens: ${descricoes.join('; ')}`);
    };

    if (descricoesMarcadas().length) { ler(); return; }

    if (!preferencias.descricaoImagens) {
      setPreferencias((atual) => ({ ...atual, descricaoImagens: true }));
      anunciarRef.current('Descrição de imagens ativada. Preparando a leitura...');
    }

    // A marcação das imagens acontece no efeito logo após a mudança de estado.
    let tentativas = 0;
    const esperar = () => {
      if (descricoesMarcadas().length) { ler(); return; }
      tentativas += 1;
      if (tentativas >= 20) {
        anunciarRef.current('Nenhuma imagem com descrição encontrada nesta página.');
        return;
      }
      window.setTimeout(esperar, 100);
    };
    window.setTimeout(esperar, 100);
  }, [lerTexto, descricoesMarcadas, preferencias.descricaoImagens]);

  // Atalhos globais documentados no menu de acessibilidade.
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (!evento.ctrlKey || !evento.altKey) return;
      const tecla = evento.key.toLowerCase();
      if (tecla === 'a') {
        evento.preventDefault();
        setPreferencias((atual) => temAlgumRecurso(atual) ? PADRAO : TUDO);
      } else if (tecla === 'l') {
        evento.preventDefault();
        lerPagina();
      } else if (tecla === 'p') {
        evento.preventDefault();
        pararLeitura();
      } else if (tecla === 'i') {
        evento.preventDefault();
        lerDescricoesImagens();
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [lerPagina, pararLeitura, lerDescricoesImagens]);

  // Descrição de imagens: texto alternativo real, foco por teclado e barra visível.
  useEffect(() => {
    if (!preferencias.descricaoImagens) return;

    const barra = document.createElement('div');
    barra.className = 'hs-descricao-imagens';
    barra.setAttribute('role', 'status');
    barra.setAttribute('aria-live', 'polite');
    barra.textContent = 'Descrição de imagens ativada. Passe o mouse ou use Tab até uma imagem.';
    document.body.appendChild(barra);

    const originais = new Map<HTMLElement, {
      alt: string | null; ariaLabel: string | null; role: string | null; tabIndex: number;
    }>();

    const descricaoPara = (elemento: HTMLElement): string => {
      const direto = elemento.getAttribute('aria-label') || elemento.getAttribute('alt') || elemento.getAttribute('title');
      if (direto && direto.trim() && !/^(imagem|image|foto|photo|produto|product|logo)$/i.test(direto.trim())) {
        return direto.trim();
      }
      const contexto = elemento.closest('[aria-label], [title]') as HTMLElement | null;
      const doContexto = contexto?.getAttribute('aria-label') || contexto?.getAttribute('title');
      if (doContexto?.trim()) return doContexto.trim();
      let pai: HTMLElement | null = elemento.parentElement;
      for (let i = 0; pai && i < 3; i += 1) {
        const texto = (pai.innerText || '').replace(/\s+/g, ' ').trim();
        if (texto.length > 2) return texto.slice(0, 120);
        pai = pai.parentElement;
      }
      const nome = (elemento.getAttribute('src') || '').split('/').pop()?.split('?')[0]
        ?.replace(/[-_]/g, ' ').replace(/\.[a-z0-9]+$/i, '') || '';
      return nome ? `Imagem: ${nome}` : 'Imagem da HYPE STYLE';
    };

    const preparar = (elemento: HTMLElement) => {
      if (elemento.dataset.hsDesc === '1') return;
      if (!originais.has(elemento)) {
        originais.set(elemento, {
          alt: elemento.getAttribute('alt'),
          ariaLabel: elemento.getAttribute('aria-label'),
          role: elemento.getAttribute('role'),
          tabIndex: elemento.tabIndex,
        });
      }
      const descricao = descricaoPara(elemento);
      elemento.dataset.hsDesc = '1';
      elemento.setAttribute('alt', descricao);
      elemento.setAttribute('aria-label', descricao);
      elemento.setAttribute('role', 'img');
      if (!elemento.hasAttribute('tabindex')) elemento.setAttribute('tabindex', '0');
    };

    const processar = () => document.querySelectorAll<HTMLElement>('img').forEach(preparar);

    const mostrar = (alvo: EventTarget | null) => {
      const img = (alvo as HTMLElement | null)?.closest?.('img[data-hs-desc="1"]') as HTMLElement | null;
      if (!img) return;
      const descricao = img.getAttribute('aria-label') || img.getAttribute('alt') || 'Imagem sem descrição';
      barra.textContent = `Descrição da imagem: ${descricao}`;
      anunciarRef.current(descricao);
    };
    const aoMouse = (evento: MouseEvent) => mostrar(evento.target);
    const aoFoco = (evento: FocusEvent) => mostrar(evento.target);
    document.addEventListener('mouseover', aoMouse, true);
    document.addEventListener('focusin', aoFoco, true);

    processar();
    const observador = new MutationObserver(processar);
    observador.observe(document.body, { childList: true, subtree: true });

    return () => {
      observador.disconnect();
      document.removeEventListener('mouseover', aoMouse, true);
      document.removeEventListener('focusin', aoFoco, true);
      originais.forEach((valores, elemento) => {
        delete elemento.dataset.hsDesc;
        if (valores.alt === null) elemento.removeAttribute('alt'); else elemento.setAttribute('alt', valores.alt);
        if (valores.ariaLabel === null) elemento.removeAttribute('aria-label'); else elemento.setAttribute('aria-label', valores.ariaLabel);
        if (valores.role === null) elemento.removeAttribute('role'); else elemento.setAttribute('role', valores.role);
        if (valores.tabIndex === -1) elemento.removeAttribute('tabindex'); else elemento.setAttribute('tabindex', String(valores.tabIndex));
      });
      barra.remove();
    };
  }, [preferencias.descricaoImagens, location.pathname]);

  const criarSetter = <K extends keyof Preferencias>(chave: K) => useCallback((valor: Preferencias[K]) => {
    setPreferencias((atual) => ({ ...atual, [chave]: valor }));
  }, [chave]);

  const setNivelTexto = criarSetter('nivelTexto');
  const setAltoContraste = criarSetter('altoContraste');
  const setReduzirAnimacoes = criarSetter('reduzirAnimacoes');
  const setLeituraVoz = criarSetter('leituraVoz');
  const setNavegacaoTeclado = criarSetter('navegacaoTeclado');
  const setFonteDislexia = criarSetter('fonteDislexia');
  const setEspacamento = criarSetter('espacamento');
  const setCursorAmpliado = criarSetter('cursorAmpliado');
  const setDestacarLinks = criarSetter('destacarLinks');
  const setDescricaoImagens = criarSetter('descricaoImagens');
  const setBotoesMaiores = criarSetter('botoesMaiores');
  const setContrasteReforçado = criarSetter('contrasteReforçado');
  const ativarTudo = useCallback(() => setPreferencias(TUDO), []);
  const restaurar = useCallback(() => { pararLeitura(); setPreferencias(PADRAO); }, [pararLeitura]);
  const alternarTudo = useCallback(() => {
    setPreferencias((atual) => temAlgumRecurso(atual) ? PADRAO : TUDO);
  }, []);

  const value = useMemo<AcessibilidadeContextValue>(() => ({
    ...preferencias,
    setNivelTexto, setAltoContraste, setReduzirAnimacoes,
    setLeituraVoz, setNavegacaoTeclado,
    setFonteDislexia, setEspacamento, setCursorAmpliado, setDestacarLinks,
    setDescricaoImagens, setBotoesMaiores, setContrasteReforçado,
    ativarTudo, restaurar, alternarTudo, lerPagina, lerDescricoesImagens, pararLeitura, falando,
  }), [
    preferencias, setNivelTexto, setAltoContraste, setReduzirAnimacoes,
    setLeituraVoz, setNavegacaoTeclado,
    setFonteDislexia, setEspacamento, setCursorAmpliado, setDestacarLinks,
    setDescricaoImagens, setBotoesMaiores, setContrasteReforçado,
    ativarTudo, restaurar, alternarTudo, lerPagina, lerDescricoesImagens, pararLeitura, falando,
  ]);

  return <AcessibilidadeContext.Provider value={value}>{children}</AcessibilidadeContext.Provider>;
}

export function useAcessibilidade(): AcessibilidadeContextValue {
  const ctx = useContext(AcessibilidadeContext);
  if (!ctx) throw new Error('useAcessibilidade deve ser usado dentro de AccessibilityProvider');
  return ctx;
}

const estilos = StyleSheet.create({
  menuWrap: { position: 'relative' as const, zIndex: 60 },
  botao: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
    borderRadius: 20, paddingVertical: 7, paddingHorizontal: 10,
  },
  botaoAtivo: { borderColor: C.accentLight, backgroundColor: 'rgba(37,99,235,0.16)' },
  emoji: { fontSize: 17 },
  rotulo: { color: C.white, fontSize: 13, fontWeight: '800' as const },
  seta: { color: C.accentLight, fontSize: 15, fontWeight: '900' as const },
  menu: {
    position: 'absolute' as const, top: '100%' as const, right: 0, marginTop: 8,
    width: 320, maxWidth: 'calc(100vw - 32px)' as never, maxHeight: 480,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.line,
    borderRadius: 16, padding: 8, overflow: 'auto',
    shadowColor: '#000', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45, shadowRadius: 20,
  } as never,
  titulo: {
    color: C.accentLight, fontSize: 13, fontWeight: '900' as const, letterSpacing: 1.2,
    textTransform: 'uppercase' as const, paddingHorizontal: 12, paddingVertical: 9,
  },
  item: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 10, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 11,
  },
  itemAtivo: { backgroundColor: 'rgba(37,99,235,0.16)' },
  itemTexto: { color: C.white, fontSize: 15, fontWeight: '700' as const, flexShrink: 1 },
  itemValor: { color: C.muted, fontSize: 13, fontWeight: '800' as const },
  interruptor: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8 },
  interruptorTexto: { color: C.muted, fontSize: 12, fontWeight: '800' as const, letterSpacing: 0.3 },
  interruptorTextoOn: { color: C.accentLight },
  interruptorTrilha: {
    flexDirection: 'row' as const, justifyContent: 'flex-start' as const, alignItems: 'center' as const,
    width: 38, height: 22, borderRadius: 11, backgroundColor: C.line, padding: 3,
  },
  interruptorTrilhaOn: { backgroundColor: C.accentLight, justifyContent: 'flex-end' as const },
  interruptorBola: { width: 16, height: 16, borderRadius: 8, backgroundColor: C.white },
  divisor: { height: 1, backgroundColor: C.line, marginVertical: 7 },
  nota: { color: C.muted, fontSize: 13, lineHeight: 19, paddingHorizontal: 12, paddingVertical: 8 },
});

function ItemOpcao({
  rotulo, valor, ativo, onPress,
}: { rotulo: string; valor?: string; ativo?: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: Boolean(ativo) }}
      aria-checked={Boolean(ativo)}
      style={[estilos.item, ativo && estilos.itemAtivo]}
    >
      <Text style={estilos.itemTexto}>{rotulo}</Text>
      <View style={estilos.interruptor} accessible={false}>
        {valor ? <Text style={estilos.itemValor}>{valor}</Text> : null}
        <Text style={[estilos.interruptorTexto, ativo && estilos.interruptorTextoOn]}>
          {ativo ? 'Ligado' : 'Desligado'}
        </Text>
        <View style={[estilos.interruptorTrilha, ativo && estilos.interruptorTrilhaOn]}>
          <View testID="hs-bola-interruptor" style={estilos.interruptorBola} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

function ItemAcao({ rotulo, onPress, ariaKeys }: { rotulo: string; onPress: () => void; ariaKeys?: string }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      aria-keyshortcuts={ariaKeys}
      style={estilos.item}
    >
      <Text style={estilos.itemTexto}>{rotulo}</Text>
    </TouchableOpacity>
  );
}

export function AcessibilidadeSwitcher() {
  const {
    nivelTexto, altoContraste, reduzirAnimacoes,
    leituraVoz, navegacaoTeclado,
    fonteDislexia, espacamento, cursorAmpliado, destacarLinks,
    descricaoImagens, botoesMaiores, contrasteReforçado, falando,
    setNivelTexto, setAltoContraste, setReduzirAnimacoes,
    setLeituraVoz, setNavegacaoTeclado,
    setFonteDislexia, setEspacamento, setCursorAmpliado, setDestacarLinks,
    setDescricaoImagens, setBotoesMaiores, setContrasteReforçado,
    ativarTudo, restaurar, lerPagina, lerDescricoesImagens, pararLeitura,
  } = useAcessibilidade();
  const [aberto, setAberto] = useState(false);
  const ativo = temAlgumRecurso({
    nivelTexto, altoContraste, reduzirAnimacoes, leituraVoz,
    navegacaoTeclado, fonteDislexia, espacamento, cursorAmpliado, destacarLinks,
    descricaoImagens, botoesMaiores, contrasteReforçado,
  });
  const fechar = () => setAberto(false);

  const rotuloTexto = nivelTexto === 0 ? '' : nivelTexto === 1 ? 'Nível 1' : 'Nível 2';
  const rotuloEspacamento = espacamento === 0 ? 'Normal' : espacamento === 1 ? 'Amplo' : 'Máximo';
  const [dimensoesMenu, setDimensoesMenu] = useState({ altura: 480, largura: 320 });

  // Mantém o menu inteiro dentro da viewport, mesmo com zoom de texto ampliado.
  useEffect(() => {
    if (!aberto) return;
    const calcular = () => {
      const root = document.getElementById('root');
      const zoom = Number(root ? getComputedStyle(root).zoom : 1) || 1;
      const botao = document.querySelector('[aria-label^="Acessibilidade"]');
      const rect = botao?.getBoundingClientRect();
      // O botão fica fixo no canto inferior; o painel abre para cima.
      const disponivel = rect ? rect.top - 24 : window.innerHeight - 160;
      setDimensoesMenu({
        altura: Math.max(220, Math.min(480, Math.floor(disponivel / zoom))),
        largura: Math.max(240, Math.min(320, Math.floor(window.innerWidth / zoom - 24))),
      });
    };
    calcular();
    window.addEventListener('resize', calcular);
    return () => window.removeEventListener('resize', calcular);
  }, [aberto, nivelTexto]);

  // Esc também fecha o menu (esperado na navegação por teclado).
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setAberto(false);
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aberto]);

  return (
    <View nativeID="hs-acessibilidade-wrap" style={estilos.menuWrap}>
      <TouchableOpacity
        onPress={() => setAberto((valor) => !valor)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Acessibilidade: texto, leitura em voz com mouse, teclado, imagens, contraste e movimento"
        accessibilityState={{ expanded: aberto }}
        aria-expanded={aberto}
        aria-keyshortcuts="Control+Alt+A Control+Alt+L Control+Alt+P Control+Alt+I"
        style={[estilos.botao, ativo && estilos.botaoAtivo]}
      >
        <Text style={estilos.emoji}>♿</Text>
        <Text style={estilos.rotulo}>Acessib.</Text>
        <Text style={estilos.seta}>{aberto ? '⌃' : '⌄'}</Text>
      </TouchableOpacity>

      {aberto ? (
        <View
          style={[estilos.menu, { maxHeight: dimensoesMenu.altura, width: dimensoesMenu.largura }]}
          nativeID="hs-menu-acessibilidade"
          accessibilityLabel="Opções de acessibilidade"
        >
          <Text style={estilos.titulo}>1 · Texto e leitura</Text>
          <ItemOpcao rotulo="A⁺ Texto maior" valor={rotuloTexto} ativo={nivelTexto > 0}
            onPress={() => setNivelTexto(nivelTexto === 0 ? 1 : 0)} />
          <ItemOpcao rotulo="A++ Texto extra" ativo={nivelTexto === 2}
            onPress={() => setNivelTexto(nivelTexto === 2 ? 1 : 2)} />
          <ItemOpcao rotulo="Fonte para dislexia" ativo={fonteDislexia}
            onPress={() => setFonteDislexia(!fonteDislexia)} />
          <ItemOpcao rotulo="Espaçamento" valor={rotuloEspacamento} ativo={espacamento > 0}
            onPress={() => setEspacamento(espacamento === 2 ? 0 : (espacamento + 1) as Espacamento)} />
          <ItemOpcao rotulo="🔊 Leitura em voz alta" ativo={leituraVoz}
            onPress={() => setLeituraVoz(!leituraVoz)} />
          <ItemAcao rotulo={falando ? '⏹ Parar leitura' : '▶ Ler esta página'}
            ariaKeys="Control+Alt+L Control+Alt+P"
            onPress={() => { falando ? pararLeitura() : lerPagina(); fechar(); }} />

          <View style={estilos.divisor} />
          <Text style={estilos.titulo}>2 · Visão e imagens</Text>
          <ItemOpcao rotulo="◐ Alto contraste" ativo={altoContraste}
            onPress={() => setAltoContraste(!altoContraste)} />
          <ItemOpcao rotulo="◑ Contraste reforçado" ativo={contrasteReforçado}
            onPress={() => setContrasteReforçado(!contrasteReforçado)} />
          <ItemOpcao rotulo="Destacar links e botões" ativo={destacarLinks}
            onPress={() => setDestacarLinks(!destacarLinks)} />
          <ItemOpcao rotulo="🖼 Descrição de imagens" ativo={descricaoImagens}
            onPress={() => setDescricaoImagens(!descricaoImagens)} />
          <ItemAcao rotulo="🔊 Ler descrições das imagens" ariaKeys="Control+Alt+I"
            onPress={() => { lerDescricoesImagens(); fechar(); }} />

          <View style={estilos.divisor} />
          <Text style={estilos.titulo}>3 · Mouse e movimento</Text>
          <ItemOpcao rotulo="Cursor ampliado" ativo={cursorAmpliado}
            onPress={() => setCursorAmpliado(!cursorAmpliado)} />
          <ItemOpcao rotulo="Botões maiores" ativo={botoesMaiores}
            onPress={() => setBotoesMaiores(!botoesMaiores)} />
          <ItemOpcao rotulo="◌ Reduzir animações" ativo={reduzirAnimacoes}
            onPress={() => setReduzirAnimacoes(!reduzirAnimacoes)} />
          <ItemOpcao rotulo="⌨ Navegação por teclado" ativo={navegacaoTeclado}
            onPress={() => setNavegacaoTeclado(!navegacaoTeclado)} />

          <View style={estilos.divisor} />
          <Text style={estilos.titulo}>4 · Atalhos</Text>
          <Text style={estilos.nota}>Ctrl + Alt + A — ativar tudo / restaurar padrão</Text>
          <Text style={estilos.nota}>Ctrl + Alt + L — ler esta página</Text>
          <Text style={estilos.nota}>Ctrl + Alt + P — parar a leitura</Text>
          <Text style={estilos.nota}>Ctrl + Alt + I — ler descrições das imagens</Text>
          <Text style={estilos.nota}>Tab / Shift + Tab — navegar; com teclado ligado, use setas e Enter</Text>

          <View style={estilos.divisor} />
          <ItemAcao rotulo="Ativar tudo" onPress={() => { ativarTudo(); fechar(); }} ariaKeys="Control+Alt+A" />
          <ItemAcao rotulo="Restaurar padrão" onPress={() => { restaurar(); fechar(); }} />
          <Text style={estilos.nota}>
            Com Leitura em voz alta ligada: no celular, toque no texto para ouvi-lo; no computador, segure o botão do mouse e passe sobre o texto. Compatível com leitores de tela.
          </Text>
          <Text style={estilos.nota}>
            Ler esta página e ler descrições das imagens funcionam mesmo com Leitura em voz alta desligada; ler descrições liga a descrição de imagens automaticamente.
          </Text>
        </View>
      ) : null}
    </View>
  );
}
