# Autorização demonstrativa do responsável — plano curto

## Objetivo

Fazer a autorização do responsável funcionar em produção como demonstração acadêmica, com código opaco validado no backend, checkout sem pedido real e layout responsivo, sem liberar recuperação/redefinição de senha em produção.

## Escopo

### Backend

1. Separar `config.demoMode` (recuperação de senha) de `config.guardianDemoMode` (autorização do responsável), com padrão habilitado.
2. Substituir os dois bloqueios 403 de `guardian-authorization.ts` pelo novo flag.
3. Parar de enviar/armazenar CPF: remover colunas do INSERT e do schema de entrada; resposta pública continua sem last4.
4. Manter geração com `crypto.randomInt`, HMAC com segredo do servidor, expiração e uso único.
5. Atualizar texto da prévia para identificá-la como demonstração acadêmica.
6. Ajustar `demo-boundary.test.ts` para continuar provando apenas os bloqueios de senha em produção.

### Web

1. Tela de autorização: aviso de demonstração acadêmica, texto honesto sobre CPF, código selecionável e botão de copiar, aviso de validade, `nativeID`s estáveis.
2. Checkout: detectar `?demo=1`, validar situação no backend antes da conclusão simulada, não chamar `api.checkout` nem `renderApi.criarPedido` nesse modo e não mexer no carrinho.
3. `ConfirmationStep`: mesmo layout, com rótulos "Simulação concluída" / "Pedido demonstrativo" e sem link de acompanhamento de pedido real.
4. CSS mobile: card, campos, botões, código e avisos dentro da largura em 320–430px; desktop inalterado.

## Testes (RED antes de implementar)

### Backend

- `guardian-production-demo.test.ts`: em `NODE_ENV=production`, POST cria código, resposta traz aviso de demonstração, SQL de INSERT não contém CPF, código inválido é recusado pelo backend, código correto é confirmado e passa a ser inutilizável.
- `demo-boundary.test.ts`: produção continua sem token de recuperação e sem redefinição de senha.

### Web

- `guardianDemoFlow.test.ts`: textos de demonstração, ausência de envio de CPF, botão de copiar, ramificação demo no checkout com validação backend e sem chamada de pedido real, rótulo de pedido demonstrativo, CSS mobile com IDs estáveis.

## Verificação

1. `npm.cmd test` e `npm.cmd run build` nos dois pacotes.
2. Subir a app local e validar no navegador: desktop, 320, 360, 375, 390, 412 e 430px; fluxo completo e código inválido.
3. Commit conventional, push em `main`, conferir deploy no Render e `/api/health`.

## Fora de escopo

Recuperação de senha, pedidos reais, pagamentos, migração de banco, auditoria geral e alterações visuais fora da tela de autorização/do checkout demonstrativo.
