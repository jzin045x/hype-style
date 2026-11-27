import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { money } from '../api';
import {
  dicaCvvCartao, dicaNumeroCartao, dicaValidadeCartao,
  mascaraCvvCartao, mascaraNomeCartao, mascaraNumeroCartao, mascaraValidadeCartao,
} from './cartao';
import { QrPreview } from './QrPreview';
import { ck } from './styles';
import { PAGAMENTOS, PARCELAMENTOS, type CartaoCampo, type CartaoPreview, type PaymentId } from './types';

interface PaymentStepProps {
  payment: PaymentId;
  onPayment: (id: PaymentId) => void;
  erro: string;
  cartao: CartaoPreview;
  onCartao: (campo: CartaoCampo, valor: string) => void;
  onParcela: (parcelas: number) => void;
  total: number;
}

export function PaymentStep({
  payment, onPayment, erro, cartao, onCartao, onParcela, total,
}: PaymentStepProps) {
  const dicaNumero = dicaNumeroCartao(cartao.number);
  const dicaValidade = dicaValidadeCartao(cartao.expiry);
  const dicaCvv = dicaCvvCartao(cartao.cvv);

  return (
    <View style={ck.card}>
      <View style={ck.cardTopo}>
        <View style={ck.cardNumero}><Text style={ck.cardNumeroTexto}>2</Text></View>
        <View>
          <Text style={ck.cardTitulo}>Forma de pagamento</Text>
          <Text style={ck.cardDica}>Escolha como deseja pagar. Nenhuma cobrança é feita nesta etapa.</Text>
        </View>
      </View>

      {erro ? <Text role="alert" style={[ck.erro, { marginBottom: 14 }]}>{erro}</Text> : null}

      <View accessibilityRole="radiogroup" aria-label="Formas de pagamento">
        {PAGAMENTOS.map((opcao) => {
          const ativo = payment === opcao.id;
          return (
            <TouchableOpacity
              key={opcao.id}
              testID={`hs-pagamento-${opcao.id}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: ativo }}
              aria-checked={ativo}
              onPress={() => onPayment(opcao.id)}
              style={[ck.pagamentoOpcao, ativo && ck.pagamentoAtivo]}
            >
              <View style={ck.pagamentoIcone}><Text style={ck.pagamentoIconeTexto} aria-hidden>{opcao.icon}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>{opcao.label}</Text>
                <Text style={{ color: '#94A3B8', fontSize: 12, lineHeight: 18, marginTop: 3 }}>{opcao.description}</Text>
              </View>
              <View style={[ck.pagamentoRadio, ativo && ck.pagamentoRadioAtivo]}>
                {ativo ? <View style={ck.pagamentoRadioPonto} /> : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {payment === 'credit_card' ? (
        <View nativeID="hs-cartao-secao" style={ck.secaoCartao}>
          <View style={ck.secaoCabecalho}>
            <View style={ck.pagamentoIcone}><Text style={ck.pagamentoIconeTexto} aria-hidden>▤</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={ck.secaoTitulo}>Dados do cartão</Text>
              <Text style={ck.secaoDica}>Prévia ilustrativa da interface — os campos não são enviados nem armazenados.</Text>
            </View>
          </View>

          <View testID="hs-cartao-preview" style={ck.cartaoPreview}>
            <View style={ck.cartaoPreviewTopo}>
              <Text style={ck.cartaoPreviewBandeira}>HYPE STYLE</Text>
              <Text style={ck.cartaoPreviewBandeira} aria-hidden>▤</Text>
            </View>
            <Text style={ck.cartaoPreviewNumero}>{cartao.number || '•••• •••• •••• ••••'}</Text>
            <View style={ck.cartaoPreviewRodape}>
              <Text style={ck.cartaoPreviewNome}>{cartao.name || 'NOME IMPRESSO NO CARTÃO'}</Text>
              <Text style={ck.cartaoPreviewValidade}>{cartao.expiry || 'MM/AA'}</Text>
            </View>
          </View>

          <View style={ck.campoGrid}>
            <View style={ck.campoInteiro}>
              <Text style={ck.rotulo}>Número do cartão</Text>
              <TextInput
                testID="hs-cartao-numero"
                accessibilityLabel="Número do cartão, prévia ilustrativa"
                placeholder="0000 0000 0000 0000"
                placeholderTextColor="#64748B"
                value={cartao.number}
                onChangeText={(valor) => onCartao('number', mascaraNumeroCartao(valor))}
                keyboardType="numeric"
                autoCorrect={false}
                style={ck.input}
              />
              {dicaNumero ? <Text style={ck.erro}>{dicaNumero}</Text> : null}
            </View>

            <View style={ck.campoInteiro}>
              <Text style={ck.rotulo}>Nome impresso no cartão</Text>
              <TextInput
                testID="hs-cartao-nome"
                accessibilityLabel="Nome impresso no cartão, prévia ilustrativa"
                placeholder="COMO ESTÁ NO CARTÃO"
                placeholderTextColor="#64748B"
                value={cartao.name}
                onChangeText={(valor) => onCartao('name', mascaraNomeCartao(valor))}
                autoCapitalize="characters"
                autoCorrect={false}
                style={ck.input}
              />
            </View>

            <View style={ck.campoMetade}>
              <Text style={ck.rotulo}>Validade (MM/AA)</Text>
              <TextInput
                testID="hs-cartao-validade"
                accessibilityLabel="Validade do cartão no formato mês e ano, prévia ilustrativa"
                placeholder="MM/AA"
                placeholderTextColor="#64748B"
                value={cartao.expiry}
                onChangeText={(valor) => onCartao('expiry', mascaraValidadeCartao(valor))}
                keyboardType="numeric"
                autoCorrect={false}
                style={ck.input}
              />
              {dicaValidade ? <Text style={ck.erro}>{dicaValidade}</Text> : null}
            </View>

            <View style={ck.campoMetade}>
              <Text style={ck.rotulo}>CVV</Text>
              <TextInput
                testID="hs-cartao-cvv"
                accessibilityLabel="CVV do cartão, prévia ilustrativa"
                placeholder="123"
                placeholderTextColor="#64748B"
                value={cartao.cvv}
                onChangeText={(valor) => onCartao('cvv', mascaraCvvCartao(valor))}
                keyboardType="numeric"
                secureTextEntry
                autoCorrect={false}
                style={ck.input}
              />
              {dicaCvv ? <Text style={ck.erro}>{dicaCvv}</Text> : null}
            </View>
          </View>

          <Text style={ck.rotulo}>Parcelamento</Text>
          <View accessibilityRole="radiogroup" aria-label="Parcelamento ilustrativo" style={ck.parcelas}>
            {PARCELAMENTOS.map((parcelas) => {
              const ativo = cartao.installments === parcelas;
              const rotulo = parcelas === 1
                ? '1x sem juros'
                : `${parcelas}x de ${money(total / parcelas)} sem juros`;
              return (
                <TouchableOpacity
                  key={parcelas}
                  testID={`hs-cartao-parcela-${parcelas}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: ativo }}
                  aria-checked={ativo}
                  onPress={() => onParcela(parcelas)}
                  style={[ck.parcelaOpcao, ativo && ck.parcelaAtiva]}
                >
                  <Text style={[ck.parcelaTexto, ativo && ck.parcelaTextoAtivo]}>{rotulo}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={ck.avisoSeguro}>
            Prévia ilustrativa: nenhum número de cartão, nome, validade ou CVV é transmitido ao servidor ou salvo.
            Não há cobrança nem aprovação de pagamento — o pedido continua pendente.
          </Text>
        </View>
      ) : null}

      {payment === 'pix' ? (
        <View nativeID="hs-pix-secao" style={ck.secaoCartao}>
          <View style={ck.secaoCabecalho}>
            <View style={ck.pagamentoIcone}><Text style={ck.pagamentoIconeTexto} aria-hidden>◈</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={ck.secaoTitulo}>Pagamento com Pix</Text>
              <Text style={ck.secaoDica}>Instruções e QR Code ilustrativos — nenhuma cobrança é criada nesta etapa.</Text>
            </View>
          </View>

          <View style={ck.pixCaixa}>
            <QrPreview />
            <View style={ck.pixTextos}>
              <Text style={ck.pixTitulo}>QR Code ilustrativo</Text>
              <Text style={ck.pixTexto}>
                O QR Code definitivo só aparece depois que uma cobrança real for criada pelo serviço de pagamento.
              </Text>
              <Text style={ck.pixPasso}>1 · Finalize o pedido normalmente.</Text>
              <Text style={ck.pixPasso}>2 · Copie o código Pix quando ele estiver disponível.</Text>
              <Text style={ck.pixPasso}>3 · Pague no aplicativo do seu banco.</Text>
            </View>
          </View>

          <Text style={ck.avisoSeguro}>
            Esta é apenas uma prévia da interface. Nenhuma cobrança Pix foi gerada e nenhum pagamento foi confirmado.
          </Text>
        </View>
      ) : null}

      <Text style={[ck.aviso, { marginTop: 6 }]}>
        Seu pedido ficará com status pendente. Nenhuma cobrança é feita nesta etapa e nenhum dado de cartão é enviado ao servidor.
      </Text>
    </View>
  );
}
