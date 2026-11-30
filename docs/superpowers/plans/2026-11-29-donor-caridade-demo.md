# Doador e cupom CARIDADE (demonstração acadêmica) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir, apenas no checkout demonstrativo (`?demo=1`), qualquer número e qualquer imagem como dados ilustrativos de doador e liberar `CARIDADE` com os mesmos 35%, sem acumular descontos.

**Architecture:** Um helper puro decide as condições e os descontos; `Checkout.tsx` continua sendo o único lugar que calcula o total e escolhe o ramo demo/real. `CouponCards` e `DonorProof` recebem `modoDemonstracao` e só mudam nesse ramo. Backend permanece intocado.

**Tech Stack:** React + React Native Web, TypeScript, Vite, node:test, MySQL no backend.

**Spec:** `docs/superpowers/specs/2026-11-29-donor-caridade-demo-design.md`

## Global Constraints

- Simulação apenas: nenhuma verificação de autenticidade de carteirinha ou imagem no modo demo.
- Checkout normal (`/checkout` sem `demo=1`) mantém exatamente a validação atual (carteirinha ≥4, PNG/JPG/WebP/PDF ≤1,5 MB, validação no servidor).
- Backend, banco, migrações, preços, demais cupons e autorização do responsável não são alterados.
- `CARIDADE` não é cupom do banco: não criar linha, não alterar `CARIDADE10`, não acumular descontos.
- Identidade visual HYPE STYLE (preto/azul/branco); arte da carteirinha marcada como `DEMONSTRAÇÃO ACADÊMICA`, sem dados pessoais reais.

## Review Focus

- Checkout real com `CARIDADE` digitado: deve recusar com mensagem clara e não aplicar 35%. Teste em Task 3.
- `CARIDADE` com doador desmarcado, sem número ou sem imagem: deve recusar e dizer o que falta. Teste em Task 1 + validação no navegador em Task 4.
- Número de 1 caractere e imagem arbitrária no modo demo: devem ser aceitos. Teste em Task 1.
- Duplo desconto (`CARIDADE` + `DOADOR35` + outro cupom): no máximo 35% uma vez. Teste em Task 1.
- Preview da imagem anexada e responsividade 320–430 px / desktop: validação no navegador em Task 4.

---

### Task 1: Regras puras da demonstração

**Files:**
- Create: `web/src/checkout/donorDemo.ts`
- Test: `web/tests/donorDemo.test.ts`

**Interfaces:**
- Produces: `CUPOM_CARIDADE_DEMO = 'CARIDADE'`; `itensFaltantesDemo({ usarDoador, carteirinha, comprovante }): string[]`; `dadosDoadorCompletos({ modoDemonstracao, isDonor, usarDoador, carteirinha, comprovante }): boolean`.

- [ ] **Step 1: Escrever teste que falha**

`web/tests/donorDemo.test.ts`, com `node:test`:
- `itensFaltantesDemo` com tudo preenchido → `[]`.
- com número `'12345'` e sem comprovante → contém `'Anexe uma imagem de comprovante.'` e não contém `'Preencha o número...'`.
- com imagem e sem número → contém `'Preencha o número da carteirinha.'`.
- com `usarDoador: false` → contém `'Selecione a opção de doador.'`.
- `dadosDoadorCompletos` demo com carteirinha `'1'` e qualquer string de comprovante → `true`.
- `dadosDoadorCompletos` real com carteirinha `'1'` → `false`; com `'12345'` e comprovante → `true`.
- `calcularDesconto({ subtotal: 200, itens: [{ product_id: 1, subtotal: 200 }], cupom: undefined, usarDoador: true })` → `desconto === 70`, `total === 130`, `codigo === 'DOADOR35'`.
- `calcularDesconto` com cupom `HYPE15` (percent 15) e `usarDoador: false` → `desconto === 30` (outros cupons intactos).

- [ ] **Step 2: Rodar e conferir que falha**

Run: `npm.cmd test -- --test-name-pattern="demo"` em `web/`
Expected: FAIL (módulo `donorDemo.ts` não existe).

- [ ] **Step 3: Implementar o helper**

`donorDemo.ts`: constantes e funções puras acima. `itensFaltantesDemo` devolve as mensagens nesta ordem: doador, número, comprovante. `dadosDoadorCompletos` usa `itensFaltantesDemo` no ramo demo e, no ramo real, repete a regra atual (`isDonor && usarDoador && carteirinha.trim().length >= 4 && Boolean(comprovante)`). Semmutação de entrada, sem `any`.

- [ ] **Step 4: Rodar e conferir que passa**

Run: `npm.cmd test` em `web/`
Expected: PASS, incluindo os testes novos e os 42 anteriores.

### Task 2: Visual da carteirinha e do comprovante

**Files:**
- Create: `web/public/assets/carteirinha-doador-demo.svg`
- Modify: `web/src/checkout/DonorProof.tsx`
- Modify: `web/src/checkout/CouponCards.tsx`

**Interfaces:**
- Consumes: `itensFaltantesDemo`, `CUPOM_CARIDADE_DEMO` de Task 1.
- Produces: props novas `modoDemonstracao: boolean` em `DonorProof` e `CouponCards`.

- [ ] **Step 1: Escrever teste que falha**

Acrescentar em `web/tests/donorDemo.test.ts`: leitura do SVG com `readFileSync` e asserts de que contém `12345` e `DEMONSTRAÇÃO ACADÊMICA`; e leitura de `DonorProof.tsx` com assert de que contém `modoDemonstracao` e `<img` (preview).

- [ ] **Step 2: Rodar e conferir que falha**

Run: `npm.cmd test -- --test-name-pattern="carteirinha"` em `web/`
Expected: FAIL (arquivo SVG inexistente).

- [ ] **Step 3: Criar a arte e ligar as props**

SVG vetorial simples em `/assets/carteirinha-doador-demo.svg`: carteirinha azul/preta, texto `CARTEIRINHA DE DOADOR`, número `12345`, faixa `DEMONSTRAÇÃO ACADÊMICA — DADOS FICTÍCIOS`.

`DonorProof`: nova prop `modoDemonstracao`; no ramo demo aceitar `arquivo.type.startsWith('image/')`, `accept="image/*"`, sem checagem de tipo específico e sem limite de 1,5 MB (limitar a 10 MB apenas para evitar travamento do navegador, com texto explicando que é só para a simulação); quando `nome` existir, renderizar `<img src={donorProof} alt="Prévia do comprovante anexado" />` com largura máxima 100% e `borderRadius`. No ramo real manter `TIPOS_ACEITOS`, `LIMITE_BYTES` e o texto atuais.

`CouponCards`: nova prop `modoDemonstracao`; no ramo demo, acima da caixa de doador, mostrar a imagem ilustrativa e o texto `Exemplo fictício: 12345 — qualquer número e qualquer imagem são aceitos nesta demonstração.`; mostrar um cartão `CARIDADE` com botão `Usar cupom CARIDADE` ligado a `onUsar('CARIDADE')` e status `Liberado — 35% de doador` quando `itensFaltantesDemo` estiver vazio, senão `Bloqueado: <faltantes>`; repassar `modoDemonstracao` a `DonorProof`. No ramo real, não renderizar nada disso.

- [ ] **Step 4: Rodar e conferir que passa**

Run: `npm.cmd test` em `web/`
Expected: PASS.

### Task 3: Integração no checkout

**Files:**
- Modify: `web/src/screens/Checkout.tsx:251-257,298-328,354-390,551-567`

**Interfaces:**
- Consumes: `dadosDoadorCompletos`, `itensFaltantesDemo`, `CUPOM_CARIDADE_DEMO` (Task 1); props de Task 2.

- [ ] **Step 1: Escrever teste que falha**

Acrescentar em `web/tests/donorDemo.test.ts`: leitura de `Checkout.tsx` com asserts de que contém `dadosDoadorCompletos(`, `modoDemonstracao={modoDemonstracao}`, `CUPOM_CARIDADE_DEMO` e `'Cupom disponível apenas na demonstração acadêmica.'`.

- [ ] **Step 2: Rodar e conferir que falha**

Run: `npm.cmd test -- --test-name-pattern="integração"` em `web/`
Expected: FAIL.

- [ ] **Step 3: Integrar sem tocar no cálculo**

Substituir a expressão inline de `doadorDadosCompletos` por `dadosDoadorCompletos({ modoDemonstracao, isDonor, usarDoador, donorCard, donorProof: donorProof ?? '' })`. Repassar `modoDemonstracao` a `CouponCards`. Em `aplicarCodigo` e `aplicarCupom`: se `codigo === CUPOM_CARIDADE_DEMO`, então no modo demo chamar `solicitarDoador()` quando as condições estiverem completas (com anúncio `Cupom CARIDADE liberado: 35% de doador aplicado.`) ou definir `erroCupom = 'Para usar CARIDADE: ' + faltantes.join(' ')` quando faltar algo; no modo real definir `erroCupom = 'Cupom disponível apenas na demonstração acadêmica.'` e não aplicar desconto. Em `finalizar()`, usar o mesmo helper para as validações de carteirinha/comprovante. Não alterar `payload` nem o cálculo de `desconto`/`total`.

- [ ] **Step 4: Rodar e conferir que passa**

Run: `npm.cmd test` em `web/`
Expected: PASS.

### Task 4: Verificação, builds e publicação

**Files:** nenhum código novo; somente validação e git.

- [ ] **Step 1: Testes e builds**

Run (em `web/`): `npm.cmd test` e `npm.cmd run build`.
Run (em `backend/`): `npm.cmd test` e `npm.cmd run build`.
Expected: todos PASS; backend sem alterações (74 testes); único aviso aceitável é o chunk >500 kB já existente no Vite.

- [ ] **Step 2: Validação no navegador**

Abrir `/checkout?demo=1` com token de teste e validar os 8 cenários do pedido: número+imagem liberam; número sem imagem bloqueia; imagem sem número bloqueia; doador desmarcado bloqueia; `CARIDADE` com os três requisitos aplica 35% uma vez; `DOADOR35` continua 35%; `HYPE15`/outros cupons continuam; sem duplicidade. Conferir preview da imagem, arte da carteirinha e larguras 320/360/375/390/412/430 px e 1280 px sem scroll horizontal.

- [ ] **Step 3: Commit e push**

`git add -A` (inclui o spec e o plano), `git commit -m "feat(web): demonstra doador e cupom CARIDADE no checkout"`, `git push origin main`.

- [ ] **Step 4: Deploy**

 conferir `/api/health` e o bundle publicado no Render contendo `CARIDADE` e `DEMONSTRAÇÃO ACADÊMICA`; repetir o cenário `CARIDADE` em produção com `?demo=1`, sem pedido real (nenhuma chamada a `/api/checkout`).
