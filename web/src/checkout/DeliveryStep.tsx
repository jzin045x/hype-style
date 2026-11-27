import { Text, View } from 'react-native';
import type { CheckoutForm } from './types';
import { CheckoutField } from './CheckoutField';
import { ck } from './styles';

type Campo = keyof CheckoutForm;

export function DeliveryStep({
  form, setCampo, onCepChange, onCepBlur, cepStatus, cepMensagem, erros, erroGeral,
}: {
  form: CheckoutForm;
  setCampo: (campo: Campo, valor: string) => void;
  onCepChange: (valor: string) => void;
  onCepBlur: () => void;
  cepStatus: 'idle' | 'buscando' | 'ok' | 'erro';
  cepMensagem: string;
  erros: Partial<Record<Campo, string>>;
  erroGeral: string;
}) {
  return (
    <View style={ck.card}>
      <View style={ck.cardTopo}>
        <View style={ck.cardNumero}><Text style={ck.cardNumeroTexto}>1</Text></View>
        <View>
          <Text style={ck.cardTitulo}>Dados de entrega</Text>
          <Text style={ck.cardDica}>O endereço será salvo junto com o seu pedido.</Text>
        </View>
      </View>

      {erroGeral ? <Text role="alert" style={[ck.erro, { marginBottom: 16 }]}>{erroGeral}</Text> : null}

      <View style={ck.linhaCampos}>
        <View style={ck.campoInteiro}>
          <CheckoutField nativeID="hs-nome" label="Nome do destinatário" value={form.customerName}
            onChangeText={(v) => setCampo('customerName', v)} placeholder="Nome completo" autoComplete="name" error={erros.customerName} />
        </View>
        <View style={ck.campoInteiro}>
          <CheckoutField nativeID="hs-email" label="E-mail" value={form.customerEmail}
            onChangeText={(v) => setCampo('customerEmail', v)} placeholder="voce@email.com"
            keyboardType="email-address" autoComplete="email" error={erros.customerEmail} />
        </View>
        <View style={ck.campoMeio}>
          <CheckoutField nativeID="hs-cep" label="CEP" value={form.shippingZip}
            onChangeText={onCepChange} onBlur={onCepBlur} placeholder="00000-000"
            keyboardType="numeric" autoComplete="postal-code" error={erros.shippingZip}
            descricao="Ao digitar os 8 números, buscamos o endereço automaticamente." />
          <View accessibilityRole="status" aria-live="polite">
            {cepStatus === 'buscando' ? <Text style={ck.aviso}>Buscando endereço…</Text> : null}
            {cepStatus === 'ok' ? <Text style={[ck.aviso, { color: '#86EFAC' }]}>{cepMensagem}</Text> : null}
            {cepStatus === 'erro' ? <Text style={ck.erro}>{cepMensagem}</Text> : null}
          </View>
        </View>
        <View style={ck.campoMeio}>
          <CheckoutField nativeID="hs-rua" label="Rua / Avenida" value={form.shippingStreet}
            onChangeText={(v) => setCampo('shippingStreet', v)} placeholder="Rua, avenida, etc."
            autoComplete="address-line1" error={erros.shippingStreet} />
        </View>
        <View style={ck.campoMeio}>
          <CheckoutField nativeID="hs-numero" label="Número" value={form.shippingNumber}
            onChangeText={(v) => setCampo('shippingNumber', v)} placeholder="Ex.: 123" error={erros.shippingNumber} />
        </View>
        <View style={ck.campoMeio}>
          <CheckoutField nativeID="hs-complemento" label="Complemento (opcional)" value={form.shippingComplement}
            onChangeText={(v) => setCampo('shippingComplement', v)} placeholder="Apto, bloco, referência" />
        </View>
        <View style={ck.campoMeio}>
          <CheckoutField nativeID="hs-bairro" label="Bairro" value={form.shippingNeighborhood}
            onChangeText={(v) => setCampo('shippingNeighborhood', v)} placeholder="Seu bairro" error={erros.shippingNeighborhood} />
        </View>
        <View style={ck.campoMeio}>
          <CheckoutField nativeID="hs-cidade" label="Cidade" value={form.shippingCity}
            onChangeText={(v) => setCampo('shippingCity', v)} placeholder="Sua cidade"
            error={erros.shippingCity} />
        </View>
        <View style={ck.campoMeio}>
          <CheckoutField nativeID="hs-uf" label="Estado (UF)" value={form.shippingState}
            onChangeText={(v) => setCampo('shippingState', v.slice(0, 2).toUpperCase())} placeholder="SP" error={erros.shippingState} />
        </View>
      </View>
    </View>
  );
}
