import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { money } from '../api';
import { CheckoutField } from './CheckoutField';
import { DonorProof } from './DonorProof';
import { calcularDesconto, dataBR, descricaoAcumulo, descricaoExclusividade, descricaoProdutos, descricaoUso } from './coupons';
import { CUPOM_CARIDADE_DEMO, itensFaltantesDemo } from './donorDemo';
import { ck } from './styles';
import type { CheckoutCoupon } from './types';

async function copiar(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    /* sem permissão: tenta o fallback abaixo */
  }
  try {
    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.style.position = 'fixed';
    campo.style.opacity = '0';
    document.body.appendChild(campo);
    campo.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(campo);
    return ok;
  } catch {
    return false;
  }
}

export function CouponCards({
  cupons, codigo, onCodigo, onAplicar, onRemover, onUsar, carregando, erroCupom,
  subtotal, itens, isDonor, usarDoador, doadorAplicado, pendenteDoador, onDoador,
  donorCard, onDonorCard, erroDonorCard,
  donorProof, donorProofName, onDonorProof, onDonorProofError, onDonorProofRemover, erroDonorProof,
  modoDemonstracao,
}: {
  modoDemonstracao: boolean;
  cupons: CheckoutCoupon[];
  codigo: string;
  onCodigo: (valor: string) => void;
  onAplicar: () => void;
  onRemover: () => void;
  onUsar: (codigo: string) => void;
  carregando: boolean;
  erroCupom: string;
  subtotal: number;
  itens: Array<{ product_id: number; subtotal: number }>;
  isDonor: boolean;
  usarDoador: boolean;
  doadorAplicado: boolean;
  pendenteDoador: boolean;
  onDoador: () => void;
  donorCard: string;
  onDonorCard: (valor: string) => void;
  erroDonorCard: string;
  donorProof: string;
  donorProofName: string;
  onDonorProof: (proof: string, nome: string) => void;
  onDonorProofError: (mensagem: string) => void;
  onDonorProofRemover: () => void;
  erroDonorProof: string;
}) {
  const [detalhes, setDetalhes] = useState<string | null>(null);
  const [copiado, setCopiado] = useState('');
  const digitado = codigo.trim().toUpperCase();
  const faltantesDemo = modoDemonstracao
    ? itensFaltantesDemo({ usarDoador, carteirinha: donorCard, comprovante: donorProof })
    : [];

  async function copiarCodigo(item: CheckoutCoupon) {
    const ok = await copiar(item.code);
    setCopiado(ok ? item.code : '');
  }

  return (
    <View style={ck.card}>
      <View style={ck.cardTopo}>
        <View style={ck.cardNumero}><Text style={ck.cardNumeroTexto}>%</Text></View>
        <View>
          <Text style={ck.cardTitulo}>Cupons de desconto</Text>
          <Text style={ck.cardDica}>Escolha um cupom disponível ou digite o seu código.</Text>
        </View>
      </View>

      <CheckoutField
        nativeID="hs-cupom" label="Código do cupom" value={codigo}
        onChangeText={(valor) => onCodigo(valor.toUpperCase())} placeholder="Ex.: HYPE15"
        descricao="O desconto é validado novamente no servidor ao criar o pedido."
      />
      <View style={ck.cupomBotoes}>
        <TouchableOpacity testID="hs-aplicar-cupom" accessibilityRole="button" onPress={onAplicar} style={[ck.minibotao, { flex: 1 }]}>
          <Text style={ck.minibotaoTexto}>Aplicar cupom</Text>
        </TouchableOpacity>
        {digitado ? (
          <TouchableOpacity accessibilityRole="button" onPress={onRemover} style={[ck.minibotao, { flex: 1 }]}>
            <Text style={[ck.minibotaoTexto, { color: '#FCA5A5' }]}>Remover</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {erroCupom ? <Text role="alert" style={[ck.erro, { marginTop: 8 }]}>{erroCupom}</Text> : null}
      {carregando ? <Text role="status" style={ck.aviso}>Carregando cupons disponíveis…</Text> : null}

      {cupons.map((item) => {
        const selecionado = digitado === item.code || (doadorAplicado && item.code === 'DOADOR35');
        const estimativa = calcularDesconto({ subtotal, itens, cupom: item, usarDoador: false });
        const aberto = detalhes === item.code;
        return (
          <View
            key={item.code}
            nativeID={`hs-cupom-${item.code}`}
            testID={`hs-cupom-${item.code}`}
            style={[ck.cupomCard, selecionado && ck.cupomCardAtivo]}
          >
            <View style={ck.cupomTopo}>
              <View style={{ flex: 1 }}>
                <Text style={ck.cupomCodigo}>{item.code}</Text>
                <Text style={ck.cupomPercentual}>{item.discountType === 'fixed' ? `${money(Number(item.fixedValue ?? 0))} OFF` : `${item.percent}% OFF`}</Text>
                {estimativa.indisponivel ? (
                  <Text style={ck.erro}>{estimativa.indisponivel}</Text>
                ) : (
                  <Text style={ck.cupomEconomia}>Economia estimada: {money(estimativa.desconto)}</Text>
                )}
              </View>
              {selecionado ? <Text style={{ color: '#86EFAC', fontSize: 11, fontWeight: '900' }}>APLICADO</Text> : null}
            </View>
            <TouchableOpacity
              testID={`hs-usar-${item.code}`}
              accessibilityRole="button"
              accessibilityLabel={item.code === 'DOADOR35' ? 'Usar cupom de doador DOADOR35' : `Usar cupom ${item.code}`}
              onPress={() => onUsar(item.code)}
              style={[ck.botaoOutline, { width: '100%', marginTop: 12 }]}
            >
              <Text style={[ck.botaoOutlineTexto, { fontSize: 12 }]}>
                {item.code === 'DOADOR35' ? 'Usar cupom de doador' : 'Usar este cupom'}
              </Text>
            </TouchableOpacity>
            <View style={ck.cupomBotoes}>
              <TouchableOpacity
                testID={`hs-copiar-${item.code}`} accessibilityRole="button"
                accessibilityLabel={`Copiar código ${item.code}`}
                onPress={() => void copiarCodigo(item)} style={ck.minibotao}
              >
                <Text style={ck.minibotaoTexto}>{copiado === item.code ? 'Copiado!' : 'Copiar código'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID={`hs-detalhes-${item.code}`} accessibilityRole="button"
                accessibilityState={{ expanded: aberto }} aria-expanded={aberto}
                aria-controls={`hs-detalhes-conteudo-${item.code}`}
                onPress={() => setDetalhes(aberto ? null : item.code)} style={ck.minibotao}
              >
                <Text style={ck.minibotaoTexto}>{aberto ? 'Ocultar detalhes' : 'Detalhes'}</Text>
              </TouchableOpacity>
            </View>
            {aberto ? (
              <View nativeID={`hs-detalhes-conteudo-${item.code}`} style={ck.detalhes}>
                <View style={ck.detalheLinha}>
                  <Text style={ck.detalheRotulo}>{item.discountType === 'fixed' ? 'Valor fixo' : 'Percentual'}</Text>
                  <Text style={ck.detalheValor}>{item.discountType === 'fixed' ? money(Number(item.fixedValue ?? 0)) : `${item.percent}%`}</Text>
                </View>
                <View style={ck.detalheLinha}><Text style={ck.detalheRotulo}>Valor mínimo</Text><Text style={ck.detalheValor}>{item.minValue > 0 ? money(item.minValue) : 'Sem mínimo'}</Text></View>
                <View style={ck.detalheLinha}><Text style={ck.detalheRotulo}>Teto do desconto</Text><Text style={ck.detalheValor}>{item.maxDiscount !== null ? money(item.maxDiscount) : 'Sem teto'}</Text></View>
                <View style={ck.detalheLinha}><Text style={ck.detalheRotulo}>Validade</Text><Text style={ck.detalheValor}>{dataBR(item.validFrom)} até {dataBR(item.validUntil)}</Text></View>
                <View style={ck.detalheLinha}><Text style={ck.detalheRotulo}>Acúmulo</Text><Text style={ck.detalheValor}>{descricaoAcumulo(item)}</Text></View>
                <View style={ck.detalheLinha}><Text style={ck.detalheRotulo}>Utilizações</Text><Text style={ck.detalheValor}>{descricaoUso(item)}</Text></View>
                <View style={ck.detalheLinha}><Text style={ck.detalheRotulo}>Clientes</Text><Text style={ck.detalheValor}>{descricaoExclusividade(item)}</Text></View>
                <View style={ck.detalheLinha}><Text style={ck.detalheRotulo}>Produtos</Text><Text style={ck.detalheValor}>{descricaoProdutos(item)}</Text></View>
                <View style={ck.detalheLinha}><Text style={ck.detalheRotulo}>Categorias</Text><Text style={ck.detalheValor}>{item.eligibleCategories ? item.eligibleCategories : 'Todas as categorias'}</Text></View>
                {item.conditionsText ? <Text style={{ color: '#FFFFFF', fontSize: 12, marginTop: 8 }}>{item.conditionsText}</Text> : null}
              </View>
            ) : null}
            <View accessibilityRole="status" aria-live="polite">
              {copiado === item.code ? <Text style={ck.aviso}>Código {item.code} copiado.</Text> : null}
            </View>
          </View>
        );
      })}

      {modoDemonstracao ? (
        <View nativeID="hs-doador-demo" style={{ marginTop: 18 }}>
          <img
            src="/assets/carteirinha-doador-demo.svg"
            alt="Carteirinha ilustrativa de doador com número fictício 12345"
            style={{ width: '100%', maxWidth: 360, borderRadius: 12, border: '1px solid #2563EB' }}
          />
          <Text style={[ck.cardDica, { marginTop: 8 }]}>
            Exemplo fictício: 12345 — qualquer número e qualquer imagem são aceitos nesta demonstração.
          </Text>
          <View
            nativeID="hs-cupom-CARIDADE"
            testID="hs-cupom-CARIDADE"
            style={[ck.cupomCard, faltantesDemo.length === 0 && ck.cupomCardAtivo]}
          >
            <View style={ck.cupomTopo}>
              <View style={{ flex: 1 }}>
                <Text style={ck.cupomCodigo}>{CUPOM_CARIDADE_DEMO}</Text>
                <Text style={ck.cupomPercentual}>35% OFF</Text>
                <Text style={faltantesDemo.length === 0 ? ck.cupomEconomia : ck.erro}>
                  {faltantesDemo.length === 0
                    ? 'Liberado — 35% de doador'
                    : `Bloqueado: ${faltantesDemo.join(' ')}`}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              testID="hs-usar-CARIDADE"
              accessibilityRole="button"
              onPress={() => onUsar(CUPOM_CARIDADE_DEMO)}
              style={[ck.botaoOutline, { width: '100%', marginTop: 12 }]}
            >
              <Text style={[ck.botaoOutlineTexto, { fontSize: 12 }]}>Usar cupom CARIDADE</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
      {pendenteDoador ? (
        <View nativeID="hs-doador-pendente" style={{ marginTop: 14, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#FBBF24', backgroundColor: 'rgba(251,191,36,0.08)' }}>
          <Text role="alert" style={{ color: '#FDE68A', fontSize: 13, lineHeight: 19 }}>
            Para usar o DOADOR35, confirme a caixinha abaixo, informe o número da carteirinha e anexe o comprovante. O desconto é aplicado na hora e a condição fica salva no perfil quando o pedido for confirmado.
          </Text>
        </View>
      ) : null}
      <TouchableOpacity
        nativeID="hs-doador-caixa"
        testID="hs-doador" accessibilityRole="checkbox"
        accessibilityState={{ checked: usarDoador }}
        aria-checked={usarDoador}
        onPress={onDoador}
        style={[
          { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, marginTop: 10 },
          pendenteDoador && !usarDoador && { borderWidth: 1, borderColor: '#FBBF24', borderRadius: 12, paddingHorizontal: 10 },
        ]}
      >
        <Text style={{ color: usarDoador ? '#86EFAC' : '#64748B', fontSize: 20 }} aria-hidden>
          {usarDoador ? '☑' : '☐'}
        </Text>
        <Text style={{ color: usarDoador || isDonor ? '#FFFFFF' : '#94A3B8', fontSize: 13 }}>
          Sou doador (35% OFF){usarDoador
            ? ' — informe carteirinha e anexo'
            : isDonor
              ? ' — já salvo no perfil (confirme carteirinha e anexo ao comprar)'
              : ' — marque aqui ao usar o cupom'}
        </Text>
      </TouchableOpacity>

      {usarDoador ? (
        <View nativeID="hs-doador-dados" style={{ marginTop: 4, marginBottom: 6 }}>
          <CheckoutField
            nativeID="hs-carteirinha" label="Número da carteirinha de doador"
            value={donorCard} onChangeText={onDonorCard}
            placeholder={modoDemonstracao ? 'Exemplo: 12345 (qualquer número serve)' : 'Informe o número da sua carteirinha'}
            error={erroDonorCard}
            descricao={modoDemonstracao
              ? 'Demonstração acadêmica: qualquer número preenchido é aceito, sem conferência de carteirinha.'
              : 'Informe o número que consta na sua carteirinha de doador.'}
          />
          <DonorProof
            modoDemonstracao={modoDemonstracao}
            nome={donorProofName}
            proof={donorProof}
            erro={erroDonorProof}
            onSelecionar={onDonorProof}
            onErro={onDonorProofError}
            onRemover={onDonorProofRemover}
          />
        </View>
      ) : null}
    </View>
  );
}
