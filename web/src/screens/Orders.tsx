import { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useNavigate, useParams } from 'react-router-dom';
import { api, money, type OrderDetail, type OrderSummary } from '../api';
import { Button, EmptyView, LoadingView, StatusPill } from '../components';
import { useAuth } from '../auth';
import { useSiteConfig } from '../site-config';
import { C, s } from '../theme';

function dateBR(value: string): string {
  return new Date(value).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const PAGAMENTO: Record<string, string> = {
  pix: 'PIX',
  credit_card: 'CARTÃO DE CRÉDITO',
  debit_card: 'CARTÃO DE DÉBITO',
};

function pagamentoLabel(value: string): string {
  return PAGAMENTO[value] ?? value.toUpperCase();
}

function CancelarPedido({ id, onCancelado }: { id: number; onCancelado: () => void }) {
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');

  async function cancelar(): Promise<void> {
    if (!window.confirm(`Cancelar o pedido #${id}? O estoque dos itens será devolvido.`)) return;
    setBusy(true);
    setErro('');
    try {
      await api.cancelOrder(id);
      onCancelado();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <TouchableOpacity
        testID={`hs-cancelar-pedido-${id}`}
        accessibilityRole="button"
        disabled={busy}
        accessibilityState={{ busy }}
        onPress={() => void cancelar()}
        style={{ alignSelf: 'flex-start', paddingVertical: 8 }}
      >
        <Text style={{ color: '#FCA5A5', fontSize: 12, textDecorationLine: 'underline' }}>
          {busy ? 'Cancelando…' : 'Cancelar pedido'}
        </Text>
      </TouchableOpacity>
      {erro ? <Text role="alert" style={{ color: '#FCA5A5', fontSize: 12 }}>{erro}</Text> : null}
    </View>
  );
}

export function OrdersScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    let active = true;
    api.myOrders()
      .then((data) => { if (active) setOrders(data); })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  const pedidosAtivos = orders.filter((pedido) => pedido.status !== 'cancelled');

  if (!user) {
    return (
      <View style={[s.container, s.authWrap]}>
        <EmptyView title="Entre na sua conta" text="Faça login para acompanhar seus pedidos." action={<Button title="Ir para login" onPress={() => navigate('/login?redirect=/pedidos')} />} />
      </View>
    );
  }

  return (
    <View style={[s.container, { paddingTop: 50, paddingBottom: 60 }]}>
      <Text style={s.eyebrow}>HYPE STYLE / Minha conta</Text>
      <Text style={s.pageTitle}>Meus pedidos</Text>
      <Text style={s.pageText}>Acompanhe o status de todas as suas compras.</Text>
      <TouchableOpacity
        testID="hs-ver-cancelados"
        onPress={() => navigate('/pedidos/cancelados')}
        style={{ alignSelf: 'flex-start', marginTop: 12 }}
      >
        <Text style={{ color: C.blueLight, fontSize: 13, textDecorationLine: 'underline' }}>
          Ver pedidos cancelados
        </Text>
      </TouchableOpacity>

      <View style={{ marginTop: 30 }}>
        {error ? <EmptyView title="Erro ao carregar" text={error} /> : null}
        {loading ? <LoadingView label="Carregando pedidos..." /> : pedidosAtivos.length === 0 ? (
          <EmptyView title="Nenhum pedido ainda" text="Sua primeira compra aparecerá aqui." action={<Button title="Ver catálogo" onPress={() => navigate('/catalogo')} />} />
        ) : pedidosAtivos.map((order) => (
          <View key={order.id} style={s.orderCard}>
            <TouchableOpacity activeOpacity={0.8} onPress={() => navigate(`/pedidos/${order.id}`)}>
              <View style={s.rowBetween}>
                <Text style={s.orderTitle}>Pedido #{order.id}</Text>
                <StatusPill status={order.status} />
              </View>
              <Text style={[s.mutedText, { marginTop: 8 }]}>{dateBR(order.created_at)}</Text>
              <View style={[s.rowBetween, { marginTop: 18 }]}>
                <Text style={{ color: C.muted, fontSize: 13 }}>{order.items} item(ns) · {pagamentoLabel(order.payment_method)}</Text>
                <Text style={s.price}>{money(order.total)}</Text>
              </View>
            </TouchableOpacity>
            {order.status === 'pending' ? (
              <CancelarPedido
                id={order.id}
                onCancelado={() => {
                  setOrders((atual) => atual.filter((item) => item.id !== order.id));
                  navigate('/pedidos/cancelados', { replace: true });
                }}
              />
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

export function OrderDetailScreen() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { config } = useSiteConfig();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.order(Number(id))
      .then((data) => { if (active) setOrder(data); })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (order?.status === 'cancelled') {
      navigate('/pedidos/cancelados', { replace: true });
    }
  }, [order, navigate]);

  if (loading) return <View style={[s.container, { paddingVertical: 60 }]}><LoadingView /></View>;
  if (error || !order) return <View style={[s.container, { paddingVertical: 60 }]}><EmptyView title="Pedido não encontrado" text={error} /></View>;

  return (
    <View style={[s.container, { paddingTop: 50, paddingBottom: 60 }]}>
      <Text style={s.eyebrow}>HYPE STYLE / Pedido #{order.id}</Text>
      <View style={[s.rowBetween, { marginTop: 8 }]}>
        <Text style={s.pageTitle}>Pedido #{order.id}</Text>
        <StatusPill status={order.status} />
      </View>
      <Text style={s.pageText}>Realizado em {dateBR(order.created_at)}</Text>
      {config.features?.tracking !== false ? (
        <View nativeID="hs-rastreamento" style={[s.card, { padding: 16, marginTop: 16, gap: 8 }]}>
          <Text style={s.summaryTitle}>Rastreamento</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={s.mutedText}>Situação atual:</Text>
            <StatusPill status={order.status} />
          </View>
          <Text style={s.mutedText}>Registrado em {dateBR(order.created_at)}</Text>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginTop: 24, alignItems: 'flex-start' }}>
        <View style={[s.card, { padding: 24, flex: 1, minWidth: 280 }]}>
          <Text style={s.summaryTitle}>Itens do pedido</Text>
          {order.items.map((item) => (
            <View key={item.id} style={s.summaryLine}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.white, fontSize: 14 }}>{item.product_name}</Text>
                <Text style={{ color: C.muted, fontSize: 12 }}>
                  {item.quantity}x {money(item.unit_price)}{item.size ? ` · Tamanho ${item.size}` : ''}
                </Text>
              </View>
              <Text style={{ color: C.white }}>{money(item.unit_price * item.quantity)}</Text>
            </View>
          ))}
          <View style={s.summaryTotal}>
            <Text style={s.summaryTotalText}>Total</Text>
            <Text style={[s.summaryTotalText, { color: C.blueLight }]}>{money(order.total)}</Text>
          </View>
        </View>
        <View style={[s.card, { padding: 24, flex: 1, minWidth: 280 }]}>
          <Text style={s.summaryTitle}>Entrega e pagamento</Text>
          <View style={s.summaryLine}><Text style={s.mutedText}>Destinatário</Text><Text style={{ color: C.white }}>{order.customer_name}</Text></View>
          <View style={s.summaryLine}><Text style={s.mutedText}>E-mail</Text><Text style={{ color: C.white }}>{order.customer_email}</Text></View>
          <View style={s.summaryLine}><Text style={s.mutedText}>Endereço</Text><Text style={{ color: C.white, textAlign: 'right', maxWidth: '65%' }}>{order.shipping_address}</Text></View>
          <View style={s.summaryLine}><Text style={s.mutedText}>Cidade/CEP</Text><Text style={{ color: C.white }}>{order.shipping_city} · {order.shipping_zip}</Text></View>
          <View style={s.summaryLine}><Text style={s.mutedText}>Pagamento</Text><Text style={{ color: C.white }}>{pagamentoLabel(order.payment_method)}</Text></View>
        </View>
      </View>

      {order.status === 'pending' ? (
        <View style={{ marginTop: 20 }}>
          <CancelarPedido id={order.id} onCancelado={() => {
            navigate('/pedidos/cancelados', { replace: true });
          }} />
        </View>
      ) : null}

      <View style={{ marginTop: 24 }}>
        <Button title="Voltar aos pedidos" variant="outline" onPress={() => navigate('/pedidos')} />
      </View>
    </View>
  );
}

export function CanceladosScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cancelados, setCancelados] = useState<OrderDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    let active = true;
    api.myOrders()
      .then(async (resumos) => {
        const ids = resumos.filter((pedido) => pedido.status === 'cancelled').map((pedido) => pedido.id);
        const detalhes = await Promise.all(ids.map((id) => api.order(id)));
        if (active) setCancelados(detalhes);
      })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  if (!user) {
    return (
      <View style={[s.container, s.authWrap]}>
        <EmptyView title="Entre na sua conta" text="Faça login para ver seus pedidos cancelados." action={<Button title="Ir para login" onPress={() => navigate('/login?redirect=/pedidos/cancelados')} />} />
      </View>
    );
  }

  return (
    <View style={[s.container, { paddingTop: 50, paddingBottom: 60 }]}>
      <Text style={s.eyebrow}>HYPE STYLE / Minha conta</Text>
      <Text style={s.pageTitle}>Cancelados</Text>
      <Text style={s.pageText}>Pedidos cancelados ficam separados aqui, com seus itens.</Text>

      <View style={{ marginTop: 30 }}>
        {error ? <EmptyView title="Erro ao carregar" text={error} /> : null}
        {loading ? <LoadingView label="Carregando cancelados..." /> : cancelados.length === 0 ? (
          <EmptyView title="Nenhum pedido cancelado" text="Quando você cancelar um pedido, ele aparecerá aqui." />
        ) : cancelados.map((pedido) => (
          <View key={pedido.id} style={[s.card, { padding: 20, marginBottom: 16 }]}>
            <View style={s.rowBetween}>
              <Text style={s.orderTitle}>Pedido #{pedido.id}</Text>
              <StatusPill status={pedido.status} />
            </View>
            <Text style={[s.mutedText, { marginTop: 8 }]}>{dateBR(pedido.created_at)}</Text>
            <Text style={[s.summaryTitle, { marginTop: 16 }]}>Itens do pedido</Text>
            {pedido.items.map((item) => (
              <View key={item.id} style={s.summaryLine}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.white, fontSize: 14 }}>{item.product_name}</Text>
                  <Text style={{ color: C.muted, fontSize: 12 }}>
                    {item.quantity}x {money(item.unit_price)}{item.size ? ` · Tamanho ${item.size}` : ''}
                  </Text>
                </View>
                <Text style={{ color: C.white }}>{money(item.unit_price * item.quantity)}</Text>
              </View>
            ))}
            <View style={s.summaryTotal}>
              <Text style={s.summaryTotalText}>Total</Text>
              <Text style={[s.summaryTotalText, { color: C.blueLight }]}>{money(pedido.total)}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={{ marginTop: 24 }}>
        <Button title="Voltar aos pedidos" variant="outline" onPress={() => navigate('/pedidos')} />
      </View>
    </View>
  );
}
