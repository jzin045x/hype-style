import { Image, Text, TouchableOpacity, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { imageUrl, money } from '../api';
import { Button, EmptyView, QtyStepper } from '../components';
import { useAuth } from '../auth';
import { useCart } from '../cart';
import { useToast } from '../toast';
import { C, s } from '../theme';

export function CartScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, error, update, remove, clear } = useCart();
  const { show } = useToast();

  async function run(action: () => Promise<void>, message: string) {
    try {
      await action();
      show(message);
    } catch (err) {
      show((err as Error).message, true);
    }
  }

  if (!user) {
    return (
      <View style={[s.container, s.authWrap]}>
        <EmptyView
          title="Entre na sua conta"
          text="Faça login para ver e gerenciar seu carrinho."
          action={<Button title="Ir para login" onPress={() => navigate('/login')} />}
        />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[s.container, s.authWrap]}>
        <EmptyView title="Erro ao carregar o carrinho" text={error} action={<Button title="Tentar novamente" onPress={() => window.location.reload()} />} />
      </View>
    );
  }

  if (cart.items.length === 0) {
    return (
      <View style={[s.container, s.authWrap]}>
        <EmptyView
          title="Seu carrinho está vazio"
          text="Explore a coleção e adicione suas peças favoritas."
          action={<Button title="Ver catálogo" onPress={() => navigate('/catalogo')} />}
        />
      </View>
    );
  }

  return (
    <View style={[s.container, { paddingTop: 50 }]}>
      <Text style={s.eyebrow}>HYPE STYLE / Carrinho</Text>
      <Text style={s.pageTitle}>Seu carrinho</Text>
      <Text style={s.pageText}>{cart.count} item(ns) selecionado(s)</Text>

      <View nativeID="hs-cart-layout" style={s.cartLayout}>
        <View style={s.cartList}>
          {cart.items.map((item) => (
            <View key={item.id} style={s.cartItem}>
              <TouchableOpacity onPress={() => navigate(`/produto/${item.slug}`)}>
                <Image source={{ uri: imageUrl(item.image_url) }} style={s.cartImage} resizeMode="cover" />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <TouchableOpacity onPress={() => navigate(`/produto/${item.slug}`)}>
                  <Text style={s.cartName}>{item.name}</Text>
                </TouchableOpacity>
                <Text style={[s.mutedText, { marginTop: 6 }]}>{money(item.price)} / unidade</Text>
                <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <QtyStepper value={item.quantity} onChange={(q) => void run(() => update(item.product_id, q), 'Quantidade atualizada.')} max={item.stock} />
                  <TouchableOpacity onPress={() => void run(() => remove(item.product_id), 'Item removido.')}>
                    <Text style={{ color: '#FCA5A5', fontSize: 12 }}>Remover</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={[s.price, { alignSelf: 'flex-start' }]}>{money(item.price * item.quantity)}</Text>
            </View>
          ))}
          <TouchableOpacity onPress={() => void run(clear, 'Carrinho esvaziado.')} style={{ alignSelf: 'flex-start' }}>
            <Text style={{ color: C.muted, fontSize: 12, textDecorationLine: 'underline' }}>Esvaziar carrinho</Text>
          </TouchableOpacity>
        </View>

        <View nativeID="hs-cart-summary" style={s.summary}>
          <Text style={s.summaryTitle}>Resumo do pedido</Text>
          <View style={s.summaryLine}><Text style={s.mutedText}>Subtotal</Text><Text style={{ color: C.white }}>{money(cart.total)}</Text></View>
          <View style={s.summaryLine}><Text style={s.mutedText}>Frete</Text><Text style={{ color: '#86EFAC' }}>Grátis</Text></View>
          <View style={s.summaryLine}><Text style={s.mutedText}>Entrega</Text><Text style={{ color: C.white }}>A calcular</Text></View>
          <View style={s.summaryTotal}><Text style={s.summaryTotalText}>Total</Text><Text style={[s.summaryTotalText, { color: C.blueLight }]}>{money(cart.total)}</Text></View>
          <View style={{ marginTop: 22 }}>
            <Button title="Finalizar pedido" onPress={() => navigate('/checkout')} />
          </View>
          <View style={{ marginTop: 12 }}>
            <Button title="Continuar comprando" variant="outline" onPress={() => navigate('/catalogo')} />
          </View>
          <Text style={[s.mutedText, { marginTop: 14, fontSize: 12 }]}>Frete grátis em todas as compras.</Text>
        </View>
      </View>
    </View>
  );
}
