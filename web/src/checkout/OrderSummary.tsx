import { Image, Text, TouchableOpacity, View } from 'react-native';
import { imageUrl, money, type CartItem } from '../api';
import { ck } from './styles';

export function OrderSummary({
  itens, subtotal, desconto, percentual, total, cupomAplicado, rotuloDesconto,
  acaoTitulo, onAcao, busy, onVoltar, voltarTitulo = 'Voltar ao carrinho',
}: {
  itens: CartItem[];
  subtotal: number;
  desconto: number;
  percentual: number;
  total: number;
  cupomAplicado: string;
  rotuloDesconto?: string;
  acaoTitulo: string;
  onAcao: () => void;
  busy: boolean;
  onVoltar?: () => void;
  voltarTitulo?: string;
}) {
  return (
    <View style={ck.resumo}>
      <Text style={[ck.cupomCodigo, { marginBottom: 16 }]}>Resumo do pedido</Text>
      {itens.map((item) => (
        <View key={item.id} style={ck.resumoItem}>
          <Image source={{ uri: imageUrl(item.image_url) }} style={ck.resumoImagem} resizeMode="cover" />
          <View style={{ flex: 1 }}>
            <Text style={ck.resumoItemNome} numberOfLines={2}>{item.name}</Text>
            <Text style={ck.resumoItemQtd}>{item.quantity}x {money(item.price)}</Text>
            {item.size ? <Text style={ck.resumoItemQtd}>Tamanho {item.size}</Text> : null}
          </View>
        </View>
      ))}
      <View style={ck.separador} />
      <View style={ck.resumoLinha}><Text style={ck.resumoRotulo}>Subtotal</Text><Text style={ck.resumoValor}>{money(subtotal)}</Text></View>
      {desconto > 0 ? (
        <View style={ck.resumoLinha}>
          <Text style={ck.resumoRotulo}>Desconto ({rotuloDesconto ?? `${percentual}%`}{cupomAplicado ? ` · ${cupomAplicado}` : ''})</Text>
          <Text style={ck.resumoDesconto}>− {money(desconto)}</Text>
        </View>
      ) : null}
      <View style={ck.resumoLinha}><Text style={ck.resumoRotulo}>Frete</Text><Text style={ck.resumoDesconto}>Grátis</Text></View>
      <View style={ck.resumoTotal} accessibilityRole="status" aria-live="polite">
        <Text style={ck.resumoTotalTexto}>Total</Text>
        <Text style={ck.resumoTotalValor}>{money(total)}</Text>
      </View>
      <View style={{ marginTop: 22 }}>
        <TouchableOpacity
          testID="hs-acao-checkout" accessibilityRole="button" disabled={busy}
          accessibilityState={{ busy }}
          onPress={onAcao} style={[ck.botao, busy && ck.botaoDesativado]}
        >
          <Text style={ck.botaoTexto}>{busy ? 'Processando…' : acaoTitulo}</Text>
        </TouchableOpacity>
      </View>
      {onVoltar ? (
        <View style={{ marginTop: 10 }}>
          <TouchableOpacity accessibilityRole="button" onPress={onVoltar} style={[ck.botao, ck.botaoOutline]}>
            <Text style={[ck.botaoTexto, ck.botaoOutlineTexto]}>{voltarTitulo}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}
