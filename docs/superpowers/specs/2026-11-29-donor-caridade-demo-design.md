# Demonstração do benefício de doador e cupom CARIDADE — desenho curto

## Intenção

Dar ao TCC uma demonstração visual do fluxo de doador: número ilustrativo `12345`, carteirinha ilustrativa, qualquer número aceito, qualquer imagem aceita como comprovante e visualização da imagem. O cupom `CARIDADE` só é liberado com doador marcado + número preenchido + imagem anexada. Nada disso pode virar comprovação real em produção.

## Estado atual (investigado)

- `web/src/checkout/CouponCards.tsx` + `Checkout.tsx`: a opção “Sou doador (35% OFF)” só gera desconto com `donorCard >= 4` e `donorProof`; ao completar, o desconto de 35% (`DOADOR35`) tem prioridade e limpa o cupom digitado.
- `web/src/checkout/DonorProof.tsx`: aceita PNG/JPG/WebP/PDF até 1,5 MB e mostra só o nome do arquivo.
- `backend/src/routes/orders.ts`: revalida carteirinha e comprovante pelo cabeçalho real dos bytes (`arquivoValido`), aplica 35% na transação e salva `is_donor = 1`. Não há cupom `CARIDADE` no banco; existe `CARIDADE10` (10%) sem regra de doador.
- O checkout demonstrativo (`?demo=1`, usado pela autorização do responsável) não chama `api.checkout` e não cria pedido.

## Abordagens

1. **Relaxar a validação para todos** — rejeitada: transformaria “qualquer imagem” em comprovação aceita em pedidos reais.
2. **Flag de demonstração no checkout (`?demo=1`), apenas no frontend** — escolhida: reusa o modo já existente para a apresentação; o checkout normal e o backend permanecem com as regras atuais.
3. **Variável de ambiente no backend** — descartada: exigiria configuração no Render e alteraria a autoridade do servidor sem necessidade.

## Desenho (decisões do implementador)

- `CARIDADE` é um código **demo-only**, sem linha no banco e sem migração. No checkout real ele permanece indisponível, com mensagem explicativa; `CARIDADE10` e os demais cupons não são alterados.
- No modo demo: qualquer número não vazio e qualquer arquivo de imagem (`image/*`) são aceitos; há preview da imagem selecionada. Nenhuma verificação de autenticidade, nenhuma aprovação manual.
- As três condições são exibidas como uma lista de checagem; se faltar algo, a mensagem diz exatamente o que falta.
- `CARIDADE` não soma desconto: ele desbloqueia o **mesmo** benefício de 35%, aplicado uma única vez. Sem acúmulo com `DOADOR35` ou qualquer outro cupom.
- Uma arte vetorial `web/public/assets/carteirinha-doador-demo.svg` mostra `12345` e marca “DEMONSTRAÇÃO ACADÊMICA”; nenhum dado pessoal real.
- Backend intocado: pedidos reais continuam com validação de tipo/tamanho/cabeçalho e cálculo no servidor.

## Fora de escopo

Migrações, preços, outros cupons, regras de menor/autorização, autenticação, banco de dados e alterações no fluxo real de pedidos.
