import { Text, TouchableOpacity, View } from 'react-native';
import type { Step } from './types';
import { ck } from './styles';

const ETAPAS: Array<{ id: Step; titulo: string }> = [
  { id: 'entrega', titulo: 'Entrega' },
  { id: 'pagamento', titulo: 'Pagamento' },
  { id: 'confirmacao', titulo: 'Confirmação' },
];

export function StepProgress({ etapa, onIr }: { etapa: Step; onIr: (destino: Step) => void }) {
  const atual = ETAPAS.findIndex((item) => item.id === etapa);
  return (
    <View style={ck.progresso} accessibilityRole="group" aria-label="Etapas do checkout">
      {ETAPAS.map((item, indice) => {
        const concluida = indice < atual;
        const ativa = indice === atual;
        const navegavel = concluida && etapa !== 'confirmacao';
        const concluidoOuAtivo = concluida || ativa;
        return (
          <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity
              testID={`hs-passo-${item.id}`}
              accessibilityRole="button"
              accessibilityState={{ disabled: !navegavel }}
              aria-current={ativa ? 'step' : undefined}
              aria-disabled={!navegavel}
              accessibilityLabel={`${concluida ? '✓' : indice + 1}${item.titulo} — etapa ${indice + 1} de 3${ativa ? ', etapa atual' : concluida ? ', concluída' : ', pendente'}`}
              onPress={() => { if (navegavel) onIr(item.id); }}
              style={[
                ck.passo,
                ativa && ck.passoAtivo,
                concluida && ck.passoConcluido,
                !navegavel && { opacity: 0.72 },
              ]}
            >
              <View style={ck.passoNumero}>
                <Text style={[ck.passoTexto, ativa && ck.passoTextoAtivo, concluida && { color: '#86EFAC' }]}>
                  {concluida ? '✓' : String(indice + 1)}
                </Text>
              </View>
              <Text style={[ck.passoTexto, (ativa || concluida) && ck.passoTextoAtivo]}>{item.titulo}</Text>
            </TouchableOpacity>
            {indice < ETAPAS.length - 1 ? <Text style={ck.seta} aria-hidden>→</Text> : null}
          </View>
        );
      })}
    </View>
  );
}
