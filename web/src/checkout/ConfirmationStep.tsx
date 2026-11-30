import { Text, TouchableOpacity, View } from 'react-native';
import { money } from '../api';
import { ck } from './styles';
import { pagamentoLabel, type CreatedOrder } from './types';

export function ConfirmationStep({
  pedido, demonstrativo = false, pagamento, itens, entrega, carteirinha, onAcompanhar, onLoja,
}: {
  pedido: CreatedOrder;
  demonstrativo?: boolean;
  pagamento: string;
  itens: Array<{ id: number; name: string; quantity: number; price: number; size?: string }>;
  entrega: string;
  carteirinha: string;
  onAcompanhar: () => void;
  onLoja: () => void;
}) {
  return (
    <View style={[ck.card, ck.confirmacao]}>
      <View style={ck.selo}><Text style={ck.seloTexto} aria-hidden>✓</Text></View>
      <Text style={ck.confirmacaoTitulo}>{demonstrativo ? 'Simulação concluída' : 'Pedido registrado'}</Text>
      <Text style={ck.numeroPedido}>{demonstrativo ? 'Pedido demonstrativo' : `Pedido real #${pedido.id}`}</Text>
      <Text style={ck.pendente}>{demonstrativo ? 'Nenhuma cobrança foi feita' : 'Pagamento pendente'}</Text>
      <Text style={ck.confirmacaoTexto}>
        {demonstrativo
          ? 'Nenhum pedido, pagamento ou autorização legal real foi criado. Esta etapa existe apenas para a apresentação do TCC.'
          : 'Seu pedido foi criado com sucesso. Nenhum pagamento foi cobrado nesta etapa; o status continuará pendente até a confirmação.'}
      </Text>

      <View style={{ width: '100%', maxWidth: 520, marginTop: 26 }}>
        <View style={ck.resumoLinha}><Text style={ck.resumoRotulo}>Itens</Text><Text style={ck.resumoValor}>{itens.reduce((soma, item) => soma + item.quantity, 0)} item(ns)</Text></View>
        {itens.filter((item) => item.size).map((item) => (
          <View key={item.id} style={ck.resumoLinha}>
            <Text style={ck.resumoRotulo}>Tamanho · {item.name}</Text><Text style={ck.resumoValor}>{item.size}</Text>
          </View>
        ))}
        <View style={ck.resumoLinha}><Text style={ck.resumoRotulo}>Subtotal</Text><Text style={ck.resumoValor}>{money(pedido.subtotal)}</Text></View>
        <View style={ck.resumoLinha}>
          <Text style={ck.resumoRotulo}>Desconto{pedido.coupon ? ` (${pedido.coupon})` : ''}</Text>
          <Text style={ck.resumoDesconto}>− {money(pedido.discount)}</Text>
        </View>
        <View style={ck.resumoLinha}><Text style={ck.resumoRotulo}>Frete</Text><Text style={ck.resumoDesconto}>Grátis</Text></View>
        <View style={ck.resumoLinha}><Text style={ck.resumoRotulo}>Forma de pagamento</Text><Text style={ck.resumoValor}>{pagamentoLabel(pagamento)}</Text></View>
        <View style={ck.resumoLinha}><Text style={ck.resumoRotulo}>Entrega</Text><Text style={[ck.resumoValor, { textAlign: 'right', maxWidth: '70%' }]}>{entrega}</Text></View>
        {carteirinha ? (
          <View style={ck.resumoLinha}><Text style={ck.resumoRotulo}>Carteirinha de doador</Text><Text style={ck.resumoValor}>{carteirinha}</Text></View>
        ) : null}
        <View style={ck.resumoTotal}><Text style={ck.resumoTotalTexto}>Total</Text><Text style={ck.resumoTotalValor}>{money(pedido.total)}</Text></View>
      </View>

      <View style={[ck.acoes, { width: '100%', maxWidth: 520 }]}>
        {!demonstrativo ? (
          <TouchableOpacity testID="hs-acompanhar-pedido" accessibilityRole="button" onPress={onAcompanhar} style={[ck.botao, ck.acaoMetade]}>
            <Text style={ck.botaoTexto}>Acompanhar pedido</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity testID="hs-voltar-loja" accessibilityRole="button" onPress={onLoja} style={[ck.botao, ck.botaoOutline, ck.acaoMetade]}>
          <Text style={[ck.botaoTexto, ck.botaoOutlineTexto]}>Voltar para a loja</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
