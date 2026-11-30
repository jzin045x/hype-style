import { useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, money, renderApi, type CartItem, type CheckoutInput, type Coupon } from '../api';
import { Button, EmptyView } from '../components';
import { useAuth } from '../auth';
import { useCart } from '../cart';
import { useToast } from '../toast';
import { useSiteConfig } from '../site-config';
import { s } from '../theme';
import { CouponCards } from '../checkout/CouponCards';
import { ConfirmationStep } from '../checkout/ConfirmationStep';
import { DeliveryStep } from '../checkout/DeliveryStep';
import { OrderSummary } from '../checkout/OrderSummary';
import { PaymentStep } from '../checkout/PaymentStep';
import { StepProgress } from '../checkout/StepProgress';
import { consultarCep, mascaraCep, somenteDigitos } from '../checkout/cep';
import { DIRECT_PARAM, comoItensDeResumo, itensValidados, lerCompraDireta, limparCompraDireta, type DirectItem } from '../checkout/direct';
import { CUPONS_BASE, calcularDesconto } from '../checkout/coupons';
import { CUPOM_CARIDADE_DEMO, dadosDoadorCompletos, itensFaltantesDemo } from '../checkout/donorDemo';
import { ck } from '../checkout/styles';
import { CARTAO_VAZIO, type CartaoCampo, type CartaoPreview, type CheckoutCoupon, type CheckoutForm, type CreatedOrder, type PaymentId, type Step } from '../checkout/types';

type Erros = Partial<Record<keyof CheckoutForm, string>>;

function paraCupom(item: Coupon): CheckoutCoupon {
  return {
    code: item.code,
    percent: Number(item.percent),
    minValue: Number(item.minValue ?? 0),
    maxDiscount: item.maxDiscount === null || item.maxDiscount === undefined ? null : Number(item.maxDiscount),
    validFrom: item.validFrom ?? null,
    validUntil: item.validUntil ?? null,
    eligibleProducts: item.eligibleProducts ?? null,
    eligibleCategories: item.eligibleCategories ?? null,
    usageLimit: item.usageLimit === null || item.usageLimit === undefined ? null : Number(item.usageLimit),
    usedCount: Number(item.usedCount ?? 0),
    exclusiveCustomers: item.exclusiveCustomers ?? null,
    stackable: Boolean(item.stackable),
    conditionsText: item.conditionsText ?? null,
  };
}

function novaChave(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Leva o foco e a rolagem ao ponto da página que precisa de ação do cliente. */
function rolarPara(id: string): void {
  requestAnimationFrame(() => {
    const elemento = document.getElementById(id);
    if (!elemento) return;
    elemento.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (elemento instanceof HTMLElement) {
      elemento.setAttribute('tabindex', '-1');
      elemento.focus({ preventScroll: true });
    }
  });
}

export function CheckoutScreen() {
  const navigate = useNavigate();
  const { search, state } = useLocation();
  const tokenDireto = new URLSearchParams(search).get(DIRECT_PARAM);
  const modoDemonstracao = new URLSearchParams(search).get('demo') === '1';
  /** Compra direta vem da sessão (com token) ou do estado da navegação. */
  const [itensDiretos] = useState<DirectItem[] | null>(
    () => lerCompraDireta(tokenDireto) ?? itensValidados((state as { itensDiretos?: unknown } | null)?.itensDiretos),
  );
  const { user, refreshUser } = useAuth();
  const { cart, refresh } = useCart();
  const { show } = useToast();
  const { config } = useSiteConfig();
  const cuponsAtivos = config.features?.coupons !== false;
  const [etapa, setEtapa] = useState<Step>('entrega');
  const [anuncio, setAnuncio] = useState('');
  const [form, setForm] = useState<CheckoutForm>({
    customerName: user?.name ?? '',
    customerEmail: user?.email ?? '',
    shippingZip: '', shippingStreet: '', shippingNumber: '', shippingComplement: '',
    shippingNeighborhood: '', shippingCity: '', shippingState: '',
  });
  const [payment, setPayment] = useState<PaymentId>('pix');
  // Prévia visual do cartão: fica apenas neste estado e nunca entra no payload.
  const [cartao, setCartao] = useState<CartaoPreview>(CARTAO_VAZIO);
  const [cupons, setCupons] = useState<CheckoutCoupon[]>([]);
  const [carregandoCupons, setCarregandoCupons] = useState(true);
  const [coupon, setCoupon] = useState('');
  const [erroCupom, setErroCupom] = useState('');
  const [isDonor, setIsDonor] = useState(false);
  const [usarDoador, setUsarDoador] = useState(false);
  const [pendenteDoador, setPendenteDoador] = useState(false);
  const [donorCard, setDonorCard] = useState('');
  const [erroDonorCard, setErroDonorCard] = useState('');
  const [donorProof, setDonorProof] = useState('');
  const [donorProofName, setDonorProofName] = useState('');
  const [erroDonorProof, setErroDonorProof] = useState('');
  const [cepStatus, setCepStatus] = useState<'idle' | 'buscando' | 'ok' | 'erro'>('idle');
  const [cepMensagem, setCepMensagem] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [pedido, setPedido] = useState<CreatedOrder | null>(null);
  const [resumoPedido, setResumoPedido] = useState<{
    itens: Array<{ id: number; name: string; quantity: number; price: number; size?: string }>;
    entrega: string;
    pagamento: PaymentId;
    carteirinha: string;
  } | null>(null);
  const cepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cepAbort = useRef<AbortController | null>(null);
  const camposManuais = useRef<Set<string>>(new Set());
  const idempotencia = useRef<{ assinatura: string; chave: string }>({ assinatura: '', chave: '' });

  useEffect(() => {
    if (!cuponsAtivos) {
      setCarregandoCupons(false);
      return;
    }
    let ativo = true;
    api.coupons()
      .then((lista) => { if (ativo) setCupons(lista.map(paraCupom)); })
      .catch(() => { if (ativo) { setCupons([]); show('Cupons indisponíveis no momento.', true); } })
      .finally(() => { if (ativo) setCarregandoCupons(false); });
    api.profile()
      .then((perfil) => {
        if (!ativo) return;
        setIsDonor(Boolean(perfil.isDonor));
        setCoupon(perfil.coupon ?? '');
      })
      .catch(() => undefined);
    return () => { ativo = false; };
  }, [cuponsAtivos]);

  useEffect(() => {
    const nomes: Record<Step, string> = {
      entrega: 'Etapa 1 de 3: entrega',
      pagamento: 'Etapa 2 de 3: pagamento',
      confirmacao: 'Etapa 3 de 3: confirmação do pedido',
    };
    setAnuncio(nomes[etapa]);
    const titulo = document.getElementById('hs-etapa-titulo');
    titulo?.setAttribute('tabindex', '-1');
    titulo?.focus();
  }, [etapa]);

  useEffect(() => () => {
    if (cepTimer.current) clearTimeout(cepTimer.current);
    cepAbort.current?.abort();
  }, []);

  // Menor (ou conta sem data de nascimento) não avança para o checkout.
  // O backend repete a verificação antes de criar o pedido; aqui apenas
  // encaminhamos para a única tela de autorização, preservando a compra direta.
  useEffect(() => {
    if (user?.needsGuardianAuthorization) {
      const destino = `/checkout${search}`;
      navigate(`/autorizacao-responsavel?redirect=${encodeURIComponent(destino)}`, { replace: true });
    }
  }, [user?.needsGuardianAuthorization, navigate, search]);

  function irPara(destino: Step) {
    setErro('');
    setEtapa(destino);
  }

  function setCampo(campo: keyof CheckoutForm, valor: string) {
    if (['shippingStreet', 'shippingNeighborhood', 'shippingCity', 'shippingState'].includes(campo)) {
      camposManuais.current.add(campo);
    }
    setForm((atual) => ({ ...atual, [campo]: valor }));
    setErros((atual) => ({ ...atual, [campo]: undefined }));
  }

  /** Atualiza somente a prévia local; nada disso é enviado à API. */
  function aoCartao(campo: CartaoCampo, valor: string) {
    setCartao((atual) => ({ ...atual, [campo]: valor }));
  }

  function aoParcelar(parcelas: number) {
    setCartao((atual) => ({ ...atual, installments: parcelas }));
  }

  function aoMudarCep(valor: string) {
    const formatado = mascaraCep(valor);
    camposManuais.current.clear();
    setForm((atual) => ({ ...atual, shippingZip: formatado }));
    setErros((atual) => ({ ...atual, shippingZip: undefined }));
    if (cepTimer.current) clearTimeout(cepTimer.current);
    cepAbort.current?.abort();
    const digitos = somenteDigitos(formatado);
    if (digitos.length !== 8) {
      setCepStatus('idle');
      setCepMensagem('');
      return;
    }
    setCepStatus('buscando');
    setCepMensagem('');
    cepTimer.current = setTimeout(() => {
      const controle = new AbortController();
      cepAbort.current = controle;
      consultarCep(formatado, controle.signal)
        .then((endereco) => {
          if (controle.signal.aborted) return;
          setForm((atual) => ({
            ...atual,
            shippingStreet: camposManuais.current.has('shippingStreet') ? atual.shippingStreet : endereco.street || atual.shippingStreet,
            shippingNeighborhood: camposManuais.current.has('shippingNeighborhood') ? atual.shippingNeighborhood : endereco.neighborhood || atual.shippingNeighborhood,
            shippingCity: camposManuais.current.has('shippingCity') ? atual.shippingCity : endereco.city || atual.shippingCity,
            shippingState: camposManuais.current.has('shippingState') ? atual.shippingState : endereco.state || atual.shippingState,
          }));
          setCepStatus('ok');
          setCepMensagem('Endereço preenchido pelo ViaCEP. Confira o número e o complemento.');
          setAnuncio('Endereço preenchido automaticamente.');
        })
        .catch((falha: Error) => {
          if (controle.signal.aborted) return;
          setCepStatus('erro');
          setCepMensagem(falha.message);
          setAnuncio(falha.message);
        });
    }, 320);
  }

  function validarEntrega(): boolean {
    const proximos: Erros = {};
    if (form.customerName.trim().length < 2) proximos.customerName = 'Informe o nome do destinatário.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail.trim())) proximos.customerEmail = 'Informe um e-mail válido.';
    if (somenteDigitos(form.shippingZip).length !== 8) proximos.shippingZip = 'Informe o CEP com 8 dígitos.';
    if (!form.shippingStreet.trim()) proximos.shippingStreet = 'Informe a rua ou avenida.';
    if (!form.shippingNumber.trim()) proximos.shippingNumber = 'Informe o número.';
    if (!form.shippingNeighborhood.trim()) proximos.shippingNeighborhood = 'Informe o bairro.';
    if (!form.shippingCity.trim()) proximos.shippingCity = 'Informe a cidade.';
    if (form.shippingState.trim().length !== 2) proximos.shippingState = 'Informe a UF com 2 letras.';
    setErros(proximos);
    if (Object.keys(proximos).length) {
      setAnuncio('Revise os dados de entrega destacados.');
      return false;
    }
    return true;
  }

  /** Na compra direta o checkout ignora o carrinho: só aparece o item escolhido. */
  const itensCheckout: CartItem[] = itensDiretos ? comoItensDeResumo(itensDiretos) : cart.items;
  const subtotalCheckout = itensDiretos
    ? Number(itensDiretos.reduce((soma, item) => soma + item.price * item.quantity, 0).toFixed(2))
    : cart.total;
  const itens = itensCheckout.map((item) => ({
    product_id: item.product_id,
    subtotal: Number(item.subtotal ?? item.price * item.quantity),
  }));
  // No checkout real, carteirinha ≥4 e anexo; na demonstração, basta preencher os três campos.
  const doadorDadosCompletos = cuponsAtivos && dadosDoadorCompletos({
    modoDemonstracao, isDonor, usarDoador, carteirinha: donorCard, comprovante: donorProof,
  });
  const codigo = coupon.trim().toUpperCase();
  const cupomEscolhido = cuponsAtivos ? cupons.find((item) => item.code === codigo) : undefined;
  const descontoInfo = calcularDesconto({
    subtotal: subtotalCheckout, itens, cupom: cupomEscolhido, usarDoador: doadorDadosCompletos,
  });
  const desconto = descontoInfo.desconto;
  const total = descontoInfo.total;
  // Cupom de valor fixo tem percentual 0; mostra o valor aplicado no rótulo.
  const rotuloDesconto = cupomEscolhido?.discountType === 'fixed'
    ? money(desconto)
    : `${descontoInfo.percentual}%`;

  function aplicarDoador() {
    setPendenteDoador(false);
    const caridade = modoDemonstracao && codigo === CUPOM_CARIDADE_DEMO;
    if (!caridade) setCoupon('');
    setErroCupom('');
    setErroDonorCard('');
    setErroDonorProof('');
    setAnuncio(caridade
      ? 'Cupom CARIDADE liberado: 35% de doador aplicado.'
      : 'Cupom DOADOR35 aplicado: 35% de desconto.');
    rolarPara(caridade ? 'hs-cupom-CARIDADE' : 'hs-cupom-DOADOR35');
  }

  function solicitarDoador() {
    // A pessoa declara doador aqui mesmo, no checkout. O perfil é atualizado
    // pelo backend assim que carteirinha e anexo estiverem válidos.
    setIsDonor(true);
    setUsarDoador(true);
    setCoupon('');
    setErroCupom('');
    setErroDonorCard('');
    setErroDonorProof('');
    if (doadorDadosCompletos) {
      aplicarDoador();
      return;
    }
    setPendenteDoador(true);
    const alvo = donorCard.trim().length < 4
      ? 'hs-carteirinha'
      : !donorProof
        ? 'hs-comprovante-doador'
        : 'hs-doador-caixa';
    setAnuncio('Informe a carteirinha e anexe o comprovante para aplicar os 35%. Ao confirmar o pedido, a condição de doador fica salva no perfil.');
    rolarPara(alvo);
  }

  function aplicarCodigo(codigoCupom: string) {
    if (codigoCupom === CUPOM_CARIDADE_DEMO) {
      if (!modoDemonstracao) {
        setErroCupom('Cupom disponível apenas na demonstração acadêmica.');
        setAnuncio('Cupom disponível apenas na demonstração acadêmica.');
        return;
      }
      const faltantes = itensFaltantesDemo({
        usarDoador: usarDoador && isDonor, carteirinha: donorCard, comprovante: donorProof,
      });
      if (faltantes.length > 0) {
        const mensagem = `Para usar CARIDADE: ${faltantes.join(' ')}`;
        setErroCupom(mensagem);
        setAnuncio(mensagem);
        setCoupon(CUPOM_CARIDADE_DEMO);
        setPendenteDoador(true);
        rolarPara('hs-doador-demo');
        return;
      }
      setIsDonor(true);
      setUsarDoador(true);
      setPendenteDoador(false);
      setErroCupom('');
      setErroDonorCard('');
      setErroDonorProof('');
      setCoupon(CUPOM_CARIDADE_DEMO);
      setAnuncio('Cupom CARIDADE liberado: 35% de doador aplicado.');
      rolarPara('hs-cupom-CARIDADE');
      return;
    }
    if (codigoCupom === 'DOADOR35') {
      solicitarDoador();
      return;
    }
    setCoupon(codigoCupom);
    setUsarDoador(false);
    setPendenteDoador(false);
    setErroCupom('');
    setErroDonorCard('');
    setErroDonorProof('');
    setAnuncio(`Cupom ${codigoCupom} aplicado.`);
    rolarPara(`hs-cupom-${codigoCupom}`);
  }

  function aplicarCupom() {
    if (codigo === CUPOM_CARIDADE_DEMO) {
      aplicarCodigo(CUPOM_CARIDADE_DEMO);
      return;
    }
    const encontrado = cupons.find((item) => item.code === codigo);
    if (!encontrado) {
      setErroCupom('Cupom não encontrado entre os cupons disponíveis.');
      setAnuncio('Cupom não encontrado.');
      return;
    }
    if (encontrado.code === 'DOADOR35') {
      solicitarDoador();
      return;
    }
    setErroCupom('');
    setUsarDoador(false);
    setPendenteDoador(false);
    setAnuncio(`Cupom ${encontrado.code} aplicado.`);
  }

  function alternarDoador() {
    const proximo = !usarDoador;
    setUsarDoador(proximo);
    if (proximo) {
      setIsDonor(true);
      if (!(modoDemonstracao && codigo === CUPOM_CARIDADE_DEMO)) setCoupon('');
      setErroCupom('');
      setErroDonorCard('');
      setErroDonorProof('');
      setAnuncio('Desconto de doador de 35% selecionado. Informe a carteirinha e anexe o comprovante para aplicar.');
      if (pendenteDoador) rolarPara('hs-carteirinha');
    } else {
      setPendenteDoador(false);
      setAnuncio('Desconto de doador removido.');
    }
  }

  // Assim que carteirinha e anexo ficam válidos, aplica o desconto na tela.
  // A condição de doador só é gravada no perfil pelo backend, dentro da
  // transação do pedido — abandonar o checkout não altera o perfil.
  useEffect(() => {
    if (pendenteDoador && doadorDadosCompletos) aplicarDoador();
  }, [pendenteDoador, doadorDadosCompletos]);

  async function finalizar() {
    if (!validarEntrega()) {
      irPara('entrega');
      return;
    }
    if (modoDemonstracao && usarDoador && isDonor && !doadorDadosCompletos) {
      const mensagem = `Para usar o desconto de doador: ${itensFaltantesDemo({
        usarDoador: true, carteirinha: donorCard, comprovante: donorProof,
      }).join(' ')}`;
      setErro(mensagem);
      setAnuncio(mensagem);
      setPendenteDoador(true);
      rolarPara('hs-doador-demo');
      return;
    }
    if (!modoDemonstracao && usarDoador && isDonor && donorCard.trim().length < 4) {
      setErroDonorCard('Informe o número da carteirinha de doador (mínimo de 4 caracteres).');
      setErro('Informe a carteirinha de doador para usar o desconto de 35%.');
      setAnuncio('Informe a carteirinha de doador para usar o desconto de 35%.');
      return;
    }
    if (usarDoador && isDonor && !donorProof) {
      setErroDonorProof('Anexe a foto ou o PDF da carteirinha de doador.');
      setErro('Anexe o comprovante de doador para usar o desconto de 35%.');
      setAnuncio('Anexe o comprovante de doador para usar o desconto de 35%.');
      return;
    }
    setErroDonorCard('');
    setErroDonorProof('');
    setBusy(true);
    setErro('');
    const endereco = [form.shippingStreet, form.shippingNumber, form.shippingComplement, form.shippingNeighborhood]
      .filter(Boolean).join(', ');
    const cidade = [form.shippingCity, form.shippingState].filter(Boolean).join(' - ');
    const payload: CheckoutInput = {
      customerName: form.customerName.trim(),
      customerEmail: form.customerEmail.trim(),
      shippingAddress: endereco,
      shippingCity: cidade,
      shippingZip: form.shippingZip,
      paymentMethod: payment,
      coupon: codigo || undefined,
      useDonorDiscount: usarDoador && isDonor,
      donorCard: usarDoador && isDonor ? donorCard.trim() : undefined,
      donorProof: usarDoador && isDonor ? donorProof : undefined,
      donorProofName: usarDoador && isDonor ? donorProofName : undefined,
    };
    if (itensDiretos) {
      payload.items = itensDiretos.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        ...(item.size ? { size: item.size } : {}),
      }));
    }
    const assinatura = JSON.stringify(payload);
    if (idempotencia.current.assinatura !== assinatura) {
      idempotencia.current = { assinatura, chave: novaChave() };
    }
    const snapshot = {
      itens: itensCheckout.map((item, indice) => ({
        id: indice + 1, name: item.name, quantity: item.quantity, price: Number(item.price),
        size: itensDiretos?.[indice]?.size || undefined,
      })),
      entrega: `${endereco} — ${cidade} · ${form.shippingZip}`,
      pagamento: payment,
      carteirinha: usarDoador && isDonor ? donorCard.trim() : '',
    };
    try {
      if (modoDemonstracao) {
        const situacao = await api.guardianAuthorizationStatus();
        if (situacao.needsGuardianAuthorization) {
          throw new Error('Confirme a autorização demonstrativa do responsável antes de concluir.');
        }
        setPedido({
          id: 0,
          subtotal: subtotalCheckout,
          discount: desconto,
          coupon: descontoInfo.codigo ?? null,
          total,
          status: 'demo',
        });
        setResumoPedido(snapshot);
        const aviso = 'Simulação concluída. Nenhum pedido real foi criado.';
        show(aviso);
        setAnuncio(aviso);
        setEtapa('confirmacao');
        return;
      }
      const resultado = await api.checkout(payload, idempotencia.current.chave);
      try {
        await renderApi.criarPedido({
          itens: itensCheckout.map((item) => ({
            nome: item.name, preco: Number(item.price), quantidade: item.quantity,
          })),
          nome: payload.customerName,
          email: payload.customerEmail,
          entrega: `${payload.shippingAddress}, ${payload.shippingCity} - ${payload.shippingZip}`,
          local_entrada: 'site',
          local_saida: 'entrega',
          observacao: `Pagamento: ${payment}${desconto ? ` · Desconto ${rotuloDesconto} (${money(desconto)})` : ''}`,
          total: Number(resultado.total),
        });
      } catch {
        /* pedido local já foi salvo */
      }
      setPedido(resultado);
      setResumoPedido(snapshot);
      if (payload.useDonorDiscount) {
        // O backend já gravou is_donor na mesma transação do pedido.
        await refreshUser();
      }
      if (itensDiretos) {
        // A compra direta não mexe no carrinho: só descarta o handoff usado.
        limparCompraDireta();
      } else {
        await refresh();
      }
      show(`Pedido #${resultado.id} registrado. Pagamento pendente.`);
      setAnuncio(`Pedido #${resultado.id} registrado. Pagamento pendente.`);
      setEtapa('confirmacao');
    } catch (err) {
      setErro((err as Error).message);
      setAnuncio((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Depois de gravar o pedido o carrinho é esvaziado; a confirmação precisa continuar visível.
  if (!user || ((!itensDiretos && cart.items.length === 0) && !pedido)) {
    return (
      <View style={[s.container, s.authWrap]}>
        <EmptyView
          title="Não há itens para finalizar"
          text={itensDiretos
            ? 'Faça login para continuar com a compra deste produto.'
            : 'Adicione produtos ao carrinho e faça login para continuar.'}
          action={<Button title="Ver catálogo" onPress={() => navigate('/catalogo')} />}
        />
      </View>
    );
  }

  const titulo = etapa === 'entrega' ? 'Dados de entrega'
    : etapa === 'pagamento' ? 'Pagamento' : 'Confirmação do pedido';

  return (
    <View nativeID="hs-checkout-page" style={[s.container, ck.pagina, { paddingTop: 46, paddingBottom: 70 }]}>
      <View style={ck.cabecalho}>
        <Text style={s.eyebrow}>HYPE STYLE / Checkout</Text>
        <Text style={ck.titulo}>Finalizar pedido</Text>
        <Text style={ck.subtitulo}>Confira seus dados, use seus descontos e escolha a forma de pagamento.</Text>
        {modoDemonstracao ? (
          <Text nativeID="hs-checkout-demo" style={{ color: '#93C5FD', fontSize: 13, lineHeight: 20, marginTop: 12 }}>
            CHECKOUT DEMONSTRATIVO: simulação para o TCC. Nenhum pedido, pagamento ou autorização legal real é criado.
          </Text>
        ) : null}
        {itensDiretos ? (
          <Text style={{ color: '#93C5FD', fontSize: 13, lineHeight: 20, marginTop: 12 }}>
            Compra direta: este checkout contém somente o produto escolhido. Seu carrinho foi mantido.
          </Text>
        ) : null}
      </View>
      <StepProgress etapa={etapa} onIr={irPara} />
      <Text
        nativeID="hs-etapa-titulo"
        accessibilityRole="header" style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900', marginBottom: 16 }}
      >
        {titulo}
      </Text>
      <View accessibilityRole="status" aria-live="polite" style={{ position: 'absolute' as const, width: 1, height: 1, overflow: 'hidden' as const }}>
        <Text>{anuncio}</Text>
      </View>

      {pedido && resumoPedido ? (
        <ConfirmationStep
          pedido={pedido}
          demonstrativo={modoDemonstracao}
          pagamento={resumoPedido.pagamento}
          itens={resumoPedido.itens}
          entrega={resumoPedido.entrega}
          carteirinha={resumoPedido.carteirinha}
          onAcompanhar={() => navigate(`/pedidos/${pedido.id}`)}
          onLoja={() => navigate('/catalogo')}
        />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 26, alignItems: 'flex-start' }}>
          <View nativeID="hs-checkout-columns" style={{ flex: 1, minWidth: 320 }}>
            {etapa === 'entrega' ? (
              <DeliveryStep
                form={form} setCampo={setCampo} onCepChange={aoMudarCep}
                onCepBlur={() => undefined} cepStatus={cepStatus} cepMensagem={cepMensagem}
                erros={erros} erroGeral={erro}
              />
            ) : (
              <View>
                <PaymentStep
                  payment={payment}
                  onPayment={setPayment}
                  erro={erro}
                  cartao={cartao}
                  onCartao={aoCartao}
                  onParcela={aoParcelar}
                  total={total}
                />
                {cuponsAtivos ? (
                  <View style={{ marginTop: 20 }}>
                    <CouponCards
                      modoDemonstracao={modoDemonstracao}
                      cupons={cupons} codigo={codigo} onCodigo={setCoupon}
                    onAplicar={aplicarCupom} onRemover={() => { setCoupon(''); setErroCupom(''); setPendenteDoador(false); }}
                    onUsar={aplicarCodigo}
                    carregando={carregandoCupons} erroCupom={erroCupom}
                    subtotal={subtotalCheckout} itens={itens}
                    isDonor={isDonor} usarDoador={usarDoador && isDonor}
                    doadorAplicado={doadorDadosCompletos} pendenteDoador={pendenteDoador}
                    onDoador={alternarDoador}
                    donorCard={donorCard} onDonorCard={(valor) => { setDonorCard(valor.toUpperCase()); setErroDonorCard(''); }}
                    erroDonorCard={erroDonorCard}
                    donorProof={donorProof} donorProofName={donorProofName}
                    onDonorProof={(proof, nome) => { setDonorProof(proof); setDonorProofName(nome); setErroDonorProof(''); }}
                    onDonorProofError={(mensagem) => { setDonorProof(''); setDonorProofName(''); setErroDonorProof(mensagem); }}
                    onDonorProofRemover={() => { setDonorProof(''); setDonorProofName(''); setErroDonorProof(''); }}
                      erroDonorProof={erroDonorProof}
                    />
                  </View>
                ) : null}
                <View style={{ marginTop: 14 }}>
                  <TouchableVoltar onVoltar={() => irPara('entrega')} />
                </View>
              </View>
            )}
          </View>
          <OrderSummary
            itens={itensCheckout} subtotal={subtotalCheckout} desconto={desconto}
            percentual={descontoInfo.percentual} rotuloDesconto={rotuloDesconto} total={total}
            cupomAplicado={descontoInfo.codigo}
            acaoTitulo={etapa === 'entrega' ? 'Continuar para pagamento' : 'Finalizar pedido'}
            onAcao={() => { if (etapa === 'entrega') { if (validarEntrega()) irPara('pagamento'); } else void finalizar(); }}
            busy={busy}
            onVoltar={etapa === 'entrega'
              ? (itensDiretos
                ? () => navigate(itensDiretos[0]?.slug ? `/produto/${itensDiretos[0].slug}` : '/catalogo')
                : () => navigate('/carrinho'))
              : undefined}
            voltarTitulo={itensDiretos ? 'Voltar ao produto' : 'Voltar ao carrinho'}
          />
        </View>
      )}

      <View style={{ marginTop: 20 }}>
        <Text style={{ color: '#94A3B8', fontSize: 11 }}>
          {pedido
            ? modoDemonstracao
              ? 'Simulação concluída. Nenhum pedido real foi criado e nenhuma cobrança foi feita.'
              : `Pedido registrado por ${money(Number(pedido.total))}. Nenhuma cobrança foi realizada; o pagamento segue pendente.`
            : `${money(total)} é uma estimativa visual; o valor final é recalculado no servidor antes de gravar o pedido. Nenhuma cobrança é realizada nesta etapa.`}
        </Text>
      </View>
    </View>
  );
}

function TouchableVoltar({ onVoltar }: { onVoltar: () => void }) {
  return (
    <TouchableOpacity accessibilityRole="button" onPress={onVoltar} style={{ alignSelf: 'flex-start' as const, paddingVertical: 8 }}>
      <Text style={{ color: '#93C5FD', fontSize: 13, textDecorationLine: 'underline' }}>← Voltar para entrega</Text>
    </TouchableOpacity>
  );
}
