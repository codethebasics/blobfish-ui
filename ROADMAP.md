# Roadmap — Blobfish Frontend

> SPA React + Vite que consome a API do `blobfish-api` (repositório
> irmão, `../blobfish-api`). Este documento mapeia os recursos já
> expostos pelo backend (M1, M2 e M3 completos — ver
> `../blobfish-api/docs/IMPLEMENTATION_CHECKLIST.md` e
> `../blobfish-api/docs/ARCHITECTURE.md`) pros fluxos de tela
> correspondentes, sequenciados em marcos (`F0`–`F6`). Segue a mesma
> disciplina de processo do `blobfish-api` (`AGENTS.md` dele): cada
> item não marcado numa branch própria a partir de `develop`, commit +
> merge `--no-ff` ao concluir, checklist atualizado na mesma sessão.

## Decisões já tomadas

- **Stack**: React + Vite, SPA pura (sem SSR) — a API é stateless/JWT,
  não há necessidade de SSR hoje.
- **Localização**: repositório próprio `blobfish-frontend`, irmão de
  `blobfish-api`, publicado em
  `https://github.com/codethebasics/blobfish-ui.git`. Mesma convenção
  de branch dos repos irmãos: `master` é a branch padrão/baseline,
  `develop` é onde as `feature/*` são mescladas.
- **TypeScript**, confirmado — decisão pendente resolvida no scaffold
  (`feature/vite-react-ts-scaffold`).
- **Data-fetching/estado de servidor**: TanStack Query.
- **Roteamento**: TanStack Router, árvore de rotas via código (não
  file-based por ora — reavaliar se o número de rotas crescer muito).
- **Estilo**: Tailwind CSS v4 (config CSS-first via `@tailwindcss/vite`,
  sem `tailwind.config.js` enquanto não precisarmos customizar o tema).
- **Testes unitários/funcionais**: Vitest + React Testing Library,
  já configurados no scaffold (`npm run test`).
- **Lint/format**: `oxlint` (default do template Vite atual) +
  Prettier pra formatação (`npm run lint` / `npm run format`).
- **Biblioteca de gráficos**: Recharts, decidido no F4 junto com a
  skill `dataviz` — ver item "Usar a skill `dataviz`" na seção F4.
- **Hospedagem do estático**: Vercel, decidido no F6 — ver esse item
  na seção F6 pros detalhes (`vercel.json`, env vars, CORS).
- Este documento é só o roadmap — scaffolding de código fica para
  quando a implementação de fato começar (F0).

## Decisões pendentes (abrir quando chegar a hora, não antecipar)

- Testes e2e: provavelmente um **repositório separado** com
  Playwright, pra regressão de interface — não decidido, não iniciar
  antes de pedido explícito.
- Não há OpenAPI/Swagger no `blobfish-api` hoje — os contratos abaixo
  foram extraídos manualmente do checklist/arquitetura do backend. Se
  o backend ganhar `springdoc` no futuro, o cliente HTTP do F0 pode
  ser gerado a partir do schema em vez de escrito à mão — não é um
  bloqueio, só uma simplificação possível depois.

## Modelo de autenticação (importante pro F1)

- JWT emitido por `POST /v1/auth/login` e `POST /v1/auth/register`,
  TTL configurável (`JwtService` do backend), **sem endpoint de
  refresh** — ao expirar, o único caminho é re-login.
- Claims do token: `tenant_id`, `role` (ver `JwtService.java` do
  backend) — úteis pra UI decidir o que mostrar sem round-trip.
- JWT guardado em memória (contexto React) + `sessionStorage` só pra
  sobreviver reload de página — evitar `localStorage` puro por risco
  de XSS. Implementado no `AuthProvider` (`feature/auth-context`).
- Toda chamada autenticada manda `Authorization: Bearer <jwt>`.
- `401` em qualquer chamada → limpar sessão e redirecionar pro login
  (sem tentativa de refresh — não existe no backend).

## Coordenação com o backend

- `BLOBFISH_CORS_ALLOWED_ORIGINS` (no `.env` do `blobfish-api`)
  precisa incluir a origem onde o frontend for servido — dev:
  `http://localhost:5173` (padrão do Vite); prod: o domínio real.
  Sem isso configurado, nenhuma chamada do browser funciona (seguro
  por padrão — nenhuma origem é permitida até configurar).
- Nenhuma lógica de atendimento mora aqui — é 100% Bailey. O frontend
  só fala com o Blobfish, nunca direto com uma instância Bailey.
- **Achado ao implementar o `apiClient`**: o `blobfish-api` não tem um
  formato de erro único (`ApiExceptionHandler.java`) — `401`/`404` não
  têm corpo, vários `409`/`422`/`502` devolvem texto puro (não JSON,
  é um `String` retornado direto do controller), e erros de validação
  Bean Validation (`400`) caem no handler padrão do Spring (JSON, sem
  campo `message` garantido). O `apiClient` já lida com os três casos
  (tenta JSON, cai pro texto puro, cai pro `statusText`), mas isso
  significa que as telas de F1/F2/F3/F5 não podem contar com mensagem
  de validação por campo vinda do backend — validar no cliente antes
  de enviar (ex. senha mín. 8 caracteres) é necessário, não só
  cosmético.

---

## F0 — Setup do projeto

- [x] Scaffold Vite + React + TypeScript, com Tailwind CSS v4,
      TanStack Query + Router, Vitest/React Testing Library e
      oxlint/Prettier já configurados e verificados (`build`, `test`,
      `lint`, `dev` todos passando) — `feature/vite-react-ts-scaffold`.
- [x] Cliente HTTP único (`apiClient`), base URL configurável por env
      (`VITE_API_BASE_URL`, default `http://localhost:8080` pra dev sem
      `.env`), injeção automática do header `Authorization` via
      `setAuthToken` (a ser chamado pelo `AuthProvider` do próximo
      item), tratamento central de `401` via `setUnauthorizedHandler`
      (idem) — `feature/http-api-client`.
- [x] Contexto de autenticação (`AuthProvider`) guardando
      `{ token, tenantId, role }` decodificado do JWT — token em
      memória (estado React) + persistido em `sessionStorage` só pra
      sobreviver reload de página (decisão da seção "Modelo de
      autenticação" confirmada, não mais pendente); `logout()` roda
      automaticamente em qualquer `401` via
      `apiClient.setUnauthorizedHandler` — `feature/auth-context`.
- [x] Roteamento: rotas públicas (`/login`, `/registro`) e protegidas
      (layout autenticado) — rota pathless `_authenticated` com
      `beforeLoad` que redireciona pra `/login` se `context.auth`
      não estiver autenticado (padrão oficial do TanStack Router pra
      auth); `context.auth` vem do `AuthProvider` via `context` prop
      do `RouterProvider` (`AppRouter.tsx`), atualizado a cada render
      — `feature/app-routing`. Telas de login/registro ainda são
      placeholder (formulário de verdade é F1).
- [x] Decisão registrada: TypeScript + TanStack Query/Router (ver
      "Decisões já tomadas" acima) — `feature/vite-react-ts-scaffold`.

**F0 completo.** `npm run build`/`test`/`lint` passando (20 testes).
Próximo marco: F1 (telas reais de login/registro substituindo os
placeholders, layout autenticado com navegação).

## F1 — Autenticação e shell do painel

Cobre `POST /v1/auth/login`, `POST /v1/auth/register`.

- [x] Tela de login (email/senha) → salva JWT, redireciona pro painel
      (`src/pages/LoginPage.tsx`, `src/auth/authApi.ts`). `401` (senha
      errada) mostra "E-mail ou senha incorretos." em vez do genérico
      — demais erros caem num fallback genérico (mapeamento completo
      de status fica pro F6). **Achado**: o redirect pós-login exige
      `flushSync` ao chamar `auth.login()` antes do `navigate()` — o
      `RouterProvider` só repassa o `context.auth` novo pro router no
      próximo render do React, e sem forçar esse render o `beforeLoad`
      da rota `/` ainda vê `isAuthenticated: false` e manda de volta
      pro `/login` — `feature/login-page`.
- [x] Tela de cadastro self-service (nome do tenant, email, senha mín.
      8 caracteres) → auto-login após `201`, mesmo formato de resposta
      do login (`RegisterPage.tsx`, `authApi.register`). `409` mostra
      a mensagem literal do backend (`EmailAlreadyRegisteredException`
      já é uma frase pronta em pt-BR, "Esse email ja esta cadastrado")
      — reaproveita o achado do `apiClient` em vez de duplicar a
      mensagem. Senha curta é validada no cliente *antes* de chamar o
      backend (mensagem própria, já que o `400` do Spring não garante
      `message`) — `feature/register-page`.
- [x] Layout autenticado (navegação: Agentes, Métricas) e [x] Logout
      — só limpa o contexto local, sem chamada ao servidor (JWT é
      stateless) — entregues juntos na mesma branch
      (`feature/authenticated-layout`) porque são o mesmo componente
      na prática: o botão "Sair" mora no cabeçalho do layout, não dá
      pra separar um do outro de forma significativa. `/agentes` e
      `/metricas` ganharam rotas placeholder (igual `/login`/`/registro`
      no F0 — telas reais são F2/F4) só pra a navegação ter destino.
      **Achado que fecha um gap documentado**: a seção "Modelo de
      autenticação" já previa "`401` em qualquer chamada → limpar
      sessão e redirecionar pro login", mas nada disparava esse
      redirecionamento até agora — `AuthenticatedLayout` ganhou um
      `useEffect` que navega pra `/login` sempre que
      `auth.isAuthenticated` vira falso enquanto montado, cobrindo o
      clique em "Sair" **e** o logout automático do `401` com o mesmo
      código.

**F1 completo.** `npm run build`/`test`/`lint` passando (31 testes).
Próximo marco: F2 (gestão de agentes — a primeira tela que fala com
dados de verdade do tenant, substituindo os placeholders de
`/agentes`).

## F2 — Gestão de agentes (registro manual)

Cobre `POST /v1/agents` (modo registro manual), `GET /v1/agents`,
`GET /v1/agents/{id}`, `DELETE /v1/agents/{id}`.

- [x] Lista de agentes do tenant logado (nome, status, tipo:
      registrado vs. provisionado) — `AgentsListPage.tsx`,
      `agentsApi.listAgents` (`GET /v1/agents`), `useQuery`. Estados
      de loading/erro/vazio já tratados (padrão único consistente com
      as outras telas fica pro F6, mas cada tela já nasce sem ficar
      "quebrada" nesses casos). **Achado que exigiu mudança no
      `blobfish-api`** (`feature/agent-response-provisioned` lá):
      `AgentResponse` não devolvia `provisioned` — o campo já existia
      no domínio (coluna da M2) mas nunca tinha sido exposto na API;
      corrigido lá antes de consumir aqui (85 testes, nenhum
      novo — só duas asserções a mais nos testes existentes) —
      `feature/agents-list`.
- [x] Formulário "Registrar agente existente" (`base_url` +
      `api_key_bailey`) em `/agentes/novo` (`RegisterAgentPage.tsx`,
      `agentsApi.registerAgent`) — tratar erro de validação de escopo
      insuficiente da Bailey com mensagem específica: `422`/`502`
      reaproveitam a mensagem literal do backend (já é texto puro e
      específico, ex. "api_key_bailey invalida ou sem o escopo
      events:manage"), mesmo padrão do `409` no `RegisterPage`. No
      sucesso, invalida a query `['agents']` e volta pra `/agentes` —
      a lista já aparece atualizada sem precisar de reload —
      `feature/register-agent-page`.
- [x] Tela de detalhe do agente em `/agentes/$agentId`
      (`AgentDetailPage.tsx`, `agentsApi.getAgent`, `GET
      /v1/agents/{id}`) — status, tipo, URL da Bailey, data de
      criação. Lista de agentes ganhou link do nome pra essa tela.
      **Achado**: `useParams({ from: '/agentes/$agentId' })` falha em
      runtime ("Could not find an active match") apesar de compilar —
      usado `useParams({ strict: false })` em vez disso; não
      investigado a fundo o porquê exato (possivelmente a combinação
      de rotas-irmãs com paths absolutos sob um layout *pathless*),
      mas o comportamento funcional está testado de ponta a ponta —
      `feature/agent-detail-page`.
- [x] Ação de remover agente, com confirmação explícita — a remoção é
      destrutiva do lado do backend (cancela webhook e/ou desprovisiona
      o container). Vive na tela de detalhe: botão "Remover agente" →
      painel de confirmação inline (não `window.confirm`, pra manter a
      mesma UI) com o nome do agente e um aviso específico quando
      `provisioned` (vai desprovisionar o container) → "Sim, remover"
      chama `agentsApi.deleteAgent` (`DELETE /v1/agents/{id}`), invalida
      `['agents']` e volta pra `/agentes`. `Cancelar` fecha o painel
      sem chamar o backend — `feature/delete-agent`.

**F2 completo.** `npm run build`/`test`/`lint` passando (43 testes).
Próximo marco: F3 (provisionamento automatizado — BYOK).

## F3 — Provisionamento automatizado (BYOK)

Cobre `POST /v1/agents` (modo provisionar).

- [x] Formulário "Criar agente novo" — nome + `anthropic_api_key`/
      `openai_api_key` (BYOK, `docs/adr/0001-...md` do backend) em
      `/agentes/criar` (`ProvisionAgentPage.tsx`, `agentsApi.provisionAgent`).
      Campos write-only na UI: nunca reexibidos depois de enviados —
      `type="password"` nos dois campos de chave e a página desmonta
      ao navegar pro detalhe, sem nenhum estado guardando o valor em
      lugar nenhum além do formulário em si.
- [x] Estado de carregamento explícito e realista: provisionar sobe
      container + healthcheck + smoke test numa única chamada
      síncrona — pode demorar, não tratar como instantâneo. Mensagem
      explícita ("pode levar até um minuto... não feche esta
      página") enquanto `mutation.isPending`, botão desabilitado.
- [x] Tratamento do estado `FAILED` (smoke test falhou, mas a
      instância já existe e já está assinada) — distinto visualmente
      de "conectado" (badge vermelho + nota explicando o que
      aconteceu), com uma ação possível: o botão "Remover agente" já
      existente na tela de detalhe (F2) cobre o "remover e tentar de
      novo" citado aqui, não precisou de ação nova.

Os três itens acima foram entregues juntos numa branch só
(`feature/provision-agent-page`) — mesmo critério do F1
(layout+logout): loading state e tratamento de `FAILED` são partes
inseparáveis do mesmo formulário/fluxo, não features independentes.
Também criado `agentStatus.ts` (label + cor por status) compartilhado
entre lista e detalhe, pra "Falhou" ficar visualmente distinto nas
duas telas sem duplicar o mapeamento.

**F3 completo.** `npm run build`/`test`/`lint` passando (48 testes).
Próximo marco: F4 (métricas).

## F4 — Métricas

Cobre `GET /v1/agents/{agentId}/metrics?from=&to=`,
`GET /v1/tenants/me/metrics?from=&to=`.

- [x] Seletor de período (`from`/`to`) — `DateRangePicker.tsx`: presets
      (7/30/90 dias) + período customizado atrás de um disclosure
      ("Período customizado"), um único controle no topo que escopa
      tudo abaixo (`interaction.md` da skill `dataviz`). Trabalha em
      UTC de propósito — bate com `Instant` do backend, sem depender
      do fuso do navegador.
- [x] Dashboard por agente: contagem por tipo de evento
      (`lead.qualified`, `conversation.closed`,
      `handoff.requested`/`handoff.released`, `kb.miss`,
      `reply.generated` — catálogo em `ARCHITECTURE.md` seção 5 do
      backend) — `EventCountsChart.tsx`.
- [x] Dashboard agregado do tenant (todos os agentes) — mesmo
      componente de gráfico, uma única tela `/metricas`
      (`MetricsPage.tsx`) com um seletor "Todos os agentes" vs. um
      agente específico, em vez de duas telas separadas — o seletor
      de agente escopa junto com o período (mesma regra de
      composição do `interaction.md`).
- [x] Usar a skill `dataviz` deste ambiente ao desenhar os gráficos,
      pra manter paleta e acessibilidade consistentes. Decisões
      tomadas seguindo a skill: job da série é "comparar magnitude
      por categoria nominal" (`choosing-a-form.md`) → barras
      horizontais (rótulos pt-BR longos), 1 série só → mesmo hue em
      todas as barras, sem legenda (`color-formula.md`, slot 1 azul
      da paleta categórica validada, passo dark `#3987e5` — contraste
      checado com `validate_palette.js` contra `bg-slate-900`/`-950`
      do app: 4.9:1 / 5.5:1, bem acima do mínimo 3:1). Specs de marca
      seguidos: barra ≤24px, ponta arredondada 4px só no lado do
      valor, grade só vertical em hairline sólida (nunca tracejada),
      tooltip por barra, texto nunca na cor da série. Tabela
      (`<details>`) sempre presente como fallback de acessibilidade.
      **Decisão de biblioteca**: Recharts (pendente desde o roadmap
      original) — API declarativa, TypeScript de fábrica, suporte
      directo a `layout="vertical"` (barras horizontais) e tooltip
      customizável via `content`. **Fora de escopo deliberado**: a
      skill cobre tema claro + escuro, mas o app todo já é
      permanentemente escuro (sem toggle implementado) — o gráfico
      só segue a mesma convenção, não implementei tema claro pro
      gráfico isoladamente.

**F4 completo.** `npm run build`/`test`/`lint` passando (61 testes).
**Achado não bloqueante**: o Recharts fez o bundle de produção pular
de ~110KB pra ~230KB gzip — aceitável agora, mas se o bundle
continuar crescendo nos próximos marcos, code-splitting por rota
(`dynamic import()`, já suportado pelo Vite) é a saída natural; não
antecipado aqui porque não foi pedido e o tamanho atual não é um
problema de verdade. Próximo marco: F5 (conexão de canal).

## F5 — Conexão de canal

### Evolution (WhatsApp self-hosted)

Cobre `POST|GET|DELETE /v1/agents/{id}/channels/evolution`.

- [x] Ação "Conectar WhatsApp (Evolution)" no detalhe do agente — só
      habilitada se `agent.provisioned === true` (backend devolve
      `422` senão) — `EvolutionChannelPanel.tsx`, nova seção "Canais"
      na tela de detalhe.
- [x] Exibição do QR code (`qr_code_base64` devolvido no `POST`) —
      `toQrCodeDataUri` normaliza pro formato `data:` URI (a Evolution
      ora devolve com o prefixo, ora sem).
- [x] Polling do `GET` até o status `OPEN` (o backend já reconfigura o
      container na primeira detecção — a UI só reflete o status, não
      dispara nada além do polling) — `useQuery` com
      `refetchInterval` condicional (3s enquanto não for `OPEN`, para
      sozinho depois).
- [x] Ação de desconectar (`DELETE`), com aviso de que um pareamento
      novo será necessário depois — confirmação inline, mesmo padrão
      já usado pra remoção de agente.

**Achado — limitação do backend, não corrigida aqui**: o
`qr_code_base64` só é devolvido uma vez, no `POST` que inicia o
pareamento — não existe um jeito de "redescobrir" o QR depois (o
`GET` só devolve `connection_state`/`channel_enabled`). Se o usuário
sair da página antes de escanear e voltar, a UI não tem como mostrar
o QR de novo (guardado só em estado React local, não persistido) — a
única saída é desconectar e começar um pareamento novo. Tratado com
uma mensagem explícita em vez de deixar a tela quebrada, mas é uma
lacuna de produto genuína, não um bug do frontend — resolver exigiria
o backend persistir/expor o QR de alguma forma, fora do escopo deste
item.

### WhatsApp Cloud API (Embedded Signup da Meta)

Cobre `POST /v1/agents/{id}/channels/whatsapp-cloud`.

- [x] Integrar o SDK JS da Meta (Embedded Signup) — botão "Conectar
      WhatsApp Cloud", captura do evento `WA_EMBEDDED_SIGNUP` (devolve
      `code`, `phone_number_id`, `waba_id` direto no frontend — não é
      descoberto pelo backend via Graph API) — `metaEmbeddedSignup.ts`.
      Shape do evento conferido contra a documentação oficial da Meta
      (mesmo padrão do `MetaGraphClient` no backend) antes de
      implementar; o parser aceita `event.data` tanto como objeto
      quanto como string JSON (a doc mostra objeto, mas versões
      diferentes do SDK já mandaram string).
- [x] `POST` desses três valores pro backend — conclusão é síncrona
      (sem polling, diferente do Evolution) — `whatsappCloudApi.ts`,
      botão na tela de detalhe invalida a query do agente no sucesso
      (o agente recarregado já mostra "Conectado.").
- [x] Tratar `422`/`409` (agente não provisionado / número já
      conectado) — `422` reaproveita a mensagem do backend, `409` tem
      mensagem própria ("Esse número já está conectado a outro
      agente.").
- [x] Pré-requisito a resolver no F0/F5: de onde o frontend lê o App
      ID público da Meta pra carregar o SDK (env própria do frontend —
      o `app-secret` do backend nunca deve ser exposto aqui) —
      `VITE_META_APP_ID`. **Achado**: o `FB.login()` do Embedded
      Signup também exige um `config_id` separado (de uma configuração
      "Facebook Login for Business" no painel da Meta, não só o App
      ID) — o roadmap original não previa isso; adicionado
      `VITE_META_CONFIG_ID` junto.

**Achado — gap no backend, corrigido lá antes de consumir aqui**: o
`WhatsAppChannelController` só tem `POST`, sem nenhum jeito de
consultar depois se o canal já está conectado (diferente do
Evolution, que tem `GET` dedicado). Em vez de criar um endpoint de
status só pra isso, o `blobfish-api` passou a expor
`whatsapp_channel_enabled` em `AgentResponse` — a tela de detalhe já
carrega o agente numa chamada só, não precisava de mais uma
(`feature/agent-response-whatsapp-channel-enabled` lá).

**F5 completo.** `npm run build`/`test`/`lint` passando (82 testes).
Próximo marco: F6 (transversais/polish) — último antes do deploy.

## F6 — Transversais / polish

- [x] Padrão único de erro de API → toast/mensagem, mapeando
      `400`/`401`/`404`/`409`/`422` de forma consistente em todas as
      telas acima — `lib/errorMessage.ts` (`getErrorMessage`), usado
      por todas as telas/paineis no lugar de cada um reimplementar sua
      própria lógica. **Decisão de interpretação**: "mensagem" em vez
      de "toast" — o app já segue a convenção de mensagem inline
      (`role="alert"`) perto da ação/formulário relevante desde o F1,
      que é uma UX acessível e já estabelecida; introduzir um sistema
      de toast global (provider, fila, animação) não foi pedido
      explicitamente e seria um salto de escopo pra um item que o
      próprio checklist já aceita como "toast/mensagem". **Achado —
      fechado um gap real que *precisava* de feedback, mesmo sem
      toast**: o redirecionamento automático pro `/login` em qualquer
      `401` (`AuthenticatedLayout`, desde o F1) era silencioso — o
      usuário só via a tela de login de novo, sem saber por quê. Novo
      `sessionExpiredFlag.ts` (flag em `sessionStorage`, distinta do
      "Sair" manual) + aviso na `LoginPage` ("Sua sessão expirou.
      Entre novamente.").
- [x] Loading/empty states consistentes entre telas —
      `LoadingMessage`/`EmptyMessage`/`ErrorMessage` (componentes de
      1 linha, só pra garantir a mesma classe Tailwind em todo lugar
      em vez de cada tela repetir `text-sm text-slate-400`/etc.).
      **Achado**: `EvolutionChannelPanel` não tinha nenhum estado de
      carregamento enquanto a primeira checagem de status (`GET`)
      estava em voo — a tela ficava em branco até resolver; corrigido
      junto, já que é o mesmo padrão sendo aplicado.
- [x] Deploy do estático — **Vercel**, escolhido pelo usuário entre as
      opções (Vercel/Netlify/Nginx no host da Bailey/só preparar o
      build). `vercel.json` adicionado (`framework: vite` +
      `rewrites` devolvendo `/index.html` pra qualquer rota — sem
      isso, abrir direto uma URL tipo `/agentes/abc` devolve 404 do
      host estático antes do TanStack Router sequer carregar;
      confirmado comparando com `vite preview`, que já faz esse
      fallback de SPA por padrão e por isso mascarava o problema em
      dev). Sem mudança de build (Vercel detecta Vite automaticamente
      — `npm run build`, saída em `dist/`).

      **O que fica pro usuário fazer** (fora do alcance deste
      ambiente — exige login numa conta Vercel):
      1. Conectar o repo `codethebasics/blobfish-ui` numa conta
         Vercel (import via GitHub, detecta Vite sozinho).
      2. Configurar as env vars do projeto na Vercel (Settings →
         Environment Variables): `VITE_API_BASE_URL` (URL pública do
         `blobfish-api` em produção), `VITE_META_APP_ID`,
         `VITE_META_CONFIG_ID` (ver `.env.example`).
      3. Depois do primeiro deploy, pegar a URL gerada
         (`https://<projeto>.vercel.app` ou domínio customizado) e
         configurar `BLOBFISH_CORS_ALLOWED_ORIGINS` com ela no
         ambiente do `blobfish-api` que serve essa origem — sem isso,
         nenhuma chamada do browser funciona (CORS seguro por padrão,
         ver seção "Coordenação com o backend"). Repetir por ambiente
         se houver staging separado do de produção.

**F6 completo — roadmap original (F0–F6) encerrado.**
`npm run build`/`test`/`lint` passando (97 testes). Próximos passos
ficam a critério de quem continuar o projeto (novos marcos, testes
e2e com Playwright, etc.) — não antecipados aqui.

---

## Fora de escopo (deliberado)

- Qualquer lógica de atendimento/prompt — 100% Bailey; o frontend
  nunca fala com uma instância Bailey diretamente.
- Billing/planos — não implementado no backend ainda, não antecipar.
- Administração entre tenants (usuário interno do Blobfish) — papel
  ainda não definido no backend (`ARCHITECTURE.md` seção 3 dele), não
  antecipar.

## Histórico

| Data | O que mudou |
|---|---|
| 2026-12-06 | Roadmap inicial criado, mapeando os recursos de M1–M3 + pré-requisitos de frontend do `blobfish-api` (85 testes, todos os marcos completos) pros marcos F0–F6 acima. |
| 2026-12-07 | `feature/vite-react-ts-scaffold` — primeiro item do F0: repositório próprio criado e publicado em `blobfish-ui` (branches `master`/`develop`, mesma convenção dos repos irmãos). Scaffold Vite + React + TypeScript via `create-vite`, com Tailwind CSS v4 (`@tailwindcss/vite`), TanStack Query + Router (árvore de rotas por código, só uma rota placeholder por ora), Vitest + React Testing Library (1 teste de fumaça passando) e oxlint + Prettier. Decisões de TypeScript/data-fetching/roteamento/estilo/teste registradas em "Decisões já tomadas". `npm run build`, `npm run test`, `npm run lint` e `npm run dev` verificados manualmente (HTML servido, classes Tailwind geradas, módulos TanStack carregando). |
| 2026-12-07 | `feature/http-api-client` — segundo item do F0: `src/lib/apiClient.ts` (`get`/`post`/`put`/`delete` sobre `fetch`), base URL via `VITE_API_BASE_URL` (default de dev, `.env.example` adicionado), `setAuthToken`/`setUnauthorizedHandler` como pontos de extensão pro `AuthProvider` do próximo item. Achado registrado acima: `blobfish-api` não tem corpo de erro uniforme entre os status codes — `apiClient` já é defensivo quanto a isso (JSON → texto puro → `statusText`). 11 testes (Vitest, `fetch` mockado) cobrindo sucesso, header de autenticação, corpo vazio (204), os três formatos de erro, e o disparo do handler de `401`. `npm run build`/`test`/`lint`/`format:check` passando. |
| 2026-12-07 | `feature/auth-context` — terceiro item do F0: `AuthProvider`/`useAuth` (`src/auth/`) guardam `{ token, tenantId, role }` decodificados do JWT (`decodeJwt`, sem lib externa — payload decodificado via `atob`/`TextDecoder`, sem verificar assinatura, não é papel do cliente). Token em estado React + `sessionStorage` (decisão de "Modelo de autenticação" confirmada, não mais pendente); `logout()` dispara automaticamente em qualquer `401` (registrado em `apiClient.setUnauthorizedHandler`). Separado em `auth-context.ts` (contexto/tipos) + `AuthContext.tsx` (só o componente) + `useAuth.ts` (só o hook) pra satisfazer a regra `react/only-export-components` do oxlint (fast refresh). 6 novos testes (`renderHook`): estado inicial, decodificação no login, persistência entre remounts via `sessionStorage`, token corrompido no storage não quebra a app, logout remove o header `Authorization`, `401` desloga automaticamente. `npm run build`/`test`/`lint` passando (17 testes no total). |
| 2026-12-07 | `feature/app-routing` — quarto e último item do F0: rotas `/login` e `/registro` públicas (placeholder, telas reais são F1) + layout protegido (rota pathless `_authenticated`) com `beforeLoad` redirecionando pra `/login` quando `context.auth.isAuthenticated` é falso — padrão oficial do TanStack Router (`createRootRouteWithContext`), context vindo do `AuthProvider` via `context` prop do `RouterProvider`, recalculado a cada render (`AppRouter.tsx`, extraído de `main.tsx` pela mesma regra de fast-refresh que já tinha separado o `AuthContext`; `Placeholder` também extraído pro mesmo motivo). 4 novos testes com `createMemoryHistory` cobrindo redirecionamento, dashboard autenticado, e as duas rotas públicas. **F0 completo** — `npm run build`/`test`/`lint` passando (20 testes). |
| 2026-12-07 | `feature/login-page` — primeiro item do F1: tela de login de verdade (`LoginPage.tsx`) substitui o placeholder — formulário email/senha via `useMutation` (TanStack Query) chamando `authApi.login`, `401` mapeado pra mensagem clara, redireciona pro painel no sucesso. Novos `Button`/`TextField` reutilizáveis (Tailwind) e `authApi.ts` (wrapper fino sobre `apiClient` pros endpoints de auth). **Achado**: sem `flushSync` ao chamar `auth.login()` antes do `navigate({ to: '/' })`, o `beforeLoad` da rota protegida roda com o `context.auth` antigo (o `RouterProvider` só repassa o contexto novo no próximo render do React) e o guard manda de volta pro `/login` — corrigido forçando o re-render síncrono antes de navegar. 3 novos testes (login com sucesso, credenciais erradas, link pra `/registro`); testes de roteamento existentes ajustados pra também envolver `AuthProvider` (a `LoginPage` de verdade usa `useAuth()`, o placeholder antigo não usava) e pra distinguir o heading "Entrar" do botão com o mesmo texto. `npm run build`/`test`/`lint` passando (23 testes). |
| 2026-12-07 | `feature/register-page` — segundo item do F1: tela de cadastro self-service de verdade (`RegisterPage.tsx`, `authApi.register`) substitui o placeholder — nome da empresa + e-mail + senha, auto-login (`flushSync` + `navigate`, mesmo padrão do `LoginPage`) no sucesso. `409` reaproveita a mensagem literal do backend via `error.message` (`EmailAlreadyRegisteredException` já devolve uma frase pronta); senha com menos de 8 caracteres é bloqueada **antes** da chamada ao backend, com mensagem própria (`400` do Spring não garante corpo com `message` — achado já registrado no item do `apiClient`). 4 novos testes (sucesso completo, `409` duplicado, validação client-side sem tocar o backend, link de volta pro `/login`); 2 testes de roteamento existentes ajustados pra distinguir o heading "Criar conta" do botão com o mesmo texto (mesma causa do ajuste "Entrar" no item anterior). `npm run build`/`test`/`lint` passando (27 testes). |
| 2026-12-07 | `feature/authenticated-layout` — terceiro e quarto (últimos) itens do F1 — **F1 completo**. `AuthenticatedLayout.tsx` (nav Agentes/Métricas + botão "Sair") substitui o `<Outlet />` cru da rota `_authenticated`; `/agentes` e `/metricas` ganharam rotas placeholder só pra navegação ter destino (telas reais são F2/F4). **Achado que fecha um gap documentado no F0**: nada disparava o redirecionamento pro `/login` previsto em "Modelo de autenticação" pra qualquer `401` — resolvido com um `useEffect` no layout que observa `auth.isAuthenticated` e navega pra `/login` quando vira falso, cobrindo logout manual e automático com o mesmo código, sem acoplar `AuthProvider`/`apiClient` ao router. **Refactor de testes**: o helper `Root`/`renderApp` duplicado em três arquivos de teste (`router.test.tsx`, `LoginPage.test.tsx`, `RegisterPage.test.tsx`) foi extraído pra `src/test/renderApp.tsx` (+ `loginAs`), já que o `router.test.tsx` precisou passar a usar `AuthProvider` de verdade em vez de um `auth` fake isolado — a partir de agora rotas protegidas renderizam componentes de verdade que chamam `useAuth()`, e um `context.auth` fake só no router (sem passar pelo `AuthProvider` real) deixaria de refletir o que o componente via. 4 novos testes (nav + conteúdo, navegação entre Agentes/Métricas, logout limpa sessão e redireciona, `401` em qualquer chamada redireciona). `npm run build`/`test`/`lint` passando (31 testes). |
| 2026-12-07 | `feature/agents-list` (+ `feature/agent-response-provisioned` no `blobfish-api`) — primeiro item do F2: lista de agentes de verdade (`AgentsListPage.tsx`) substitui o placeholder em `/agentes`, `agentsApi.listAgents` sobre `GET /v1/agents` via `useQuery`. **Achado que virou mudança no backend**: `AgentResponse` não devolvia `provisioned` (só existia no domínio desde a M2) — corrigido no `blobfish-api` antes de consumir aqui, sem migração (coluna já existia), 85 testes lá passando. DTO de resposta mapeado de snake_case (`base_url`/`created_at`) pra um tipo `Agent` em camelCase (`fromDto`) em vez de expor o formato de fio direto nas telas. Config de teste: `QueryClient` dos testes ganhou `retry: false` (`src/test/renderApp.tsx`) — sem isso, o retry padrão do TanStack Query mascarava o estado de erro mockado dentro da janela do `findBy*`. 3 novos testes (lista com os dois tipos/status, vazio, erro). `npm run build`/`test`/`lint` passando (34 testes). |
| 2026-12-07 | `feature/register-agent-page` — segundo item do F2: formulário de verdade em `/agentes/novo` (`RegisterAgentPage.tsx`, `agentsApi.registerAgent`) substitui a necessidade de um placeholder (rota nova, não existia antes). Reaproveita o mesmo padrão de passthrough de mensagem de erro do `RegisterPage` (F1): `422`/`502` mostram a mensagem literal do backend, que já é específica (ex. escopo insuficiente da `api_key_bailey`). No sucesso, invalida a query `['agents']` do TanStack Query e navega pra `/agentes` — a lista mostra o agente novo sem precisar de reload manual. `AgentsListPage` ganhou o link "Registrar agente existente" como entrada pra essa tela. 3 novos testes (fluxo completo com refresh da lista, mensagem de escopo insuficiente, link de entrada a partir da lista). `npm run build`/`test`/`lint` passando (37 testes). |
| 2026-12-07 | `feature/agent-detail-page` — terceiro item do F2: tela de detalhe em `/agentes/$agentId` (`AgentDetailPage.tsx`, `agentsApi.getAgent`), mostra status/tipo/URL/data de criação. Lista de agentes ganhou link do nome pra essa tela. **Achado**: `useParams({ from: '/agentes/$agentId' })` falha em runtime (passa no `tsc`, mas lança "Could not find an active match" ao navegar) — trocado por `useParams({ strict: false })`; causa raiz não investigada a fundo (suspeita: rotas-irmãs com paths absolutos sob o layout pathless `_authenticated`), mas o comportamento está coberto de ponta a ponta pelos testes. 3 novos testes (detalhe com sucesso, erro, navegação a partir da lista). `npm run build`/`test`/`lint` passando (40 testes). |
| 2026-12-07 | `feature/delete-agent` — quarto e último item do F2 — **F2 completo**. Ação de remover agente na tela de detalhe: confirmação inline (não `window.confirm`, consistente com o resto da UI) com aviso específico quando o agente é `provisioned` (vai desprovisionar o container), "Sim, remover" chama `agentsApi.deleteAgent` (`DELETE /v1/agents/{id}`), invalida `['agents']` e volta pra `/agentes`; "Cancelar" fecha sem tocar o backend. 4 novos testes (confirmação/cancelamento sem chamar o backend, remoção com sucesso e refresh da lista, erro mantém na página). `npm run build`/`test`/`lint` passando (43 testes). |
| 2026-12-07 | `feature/provision-agent-page` — os três itens do F3 entregues juntos (justificativa na seção acima) — **F3 completo**. `ProvisionAgentPage.tsx` em `/agentes/criar` (`agentsApi.provisionAgent`): nome + chaves Anthropic/OpenAI (`type="password"`, nunca reexibidas), mensagem de loading explícita durante a chamada síncrona longa (sobe container + healthcheck + smoke test), `422`/`502` reaproveitam a mensagem literal do backend (mesmo padrão já estabelecido). Estado `FAILED` tratado na tela de detalhe (F2): badge vermelho + nota explicando que a instância existe mas o smoke test falhou, com o botão "Remover agente" (já existente) como a ação de "remover e tentar de novo". Extraído `agentStatus.ts` (label + classe de cor por status) compartilhado entre `AgentsListPage` e `AgentDetailPage`, eliminando duplicação do mapeamento que já existia nas duas. **Achado de teste**: `mockResolvedValue` reutiliza a mesma instância de `Response` entre chamadas — como o fluxo agora dispara duas chamadas em sequência (o `POST` de provisionar e o `GET` da tela de detalhe que ele abre), a segunda tentativa de ler o corpo falhava ("body already read"); trocado por `mockImplementation` retornando um `Response` novo por chamada. 5 novos testes (loading realista, sucesso `CONNECTED`, `FAILED` distinto com a ação de remoção disponível, erro `502`, link de entrada a partir da lista). `npm run build`/`test`/`lint` passando (48 testes). |
| 2026-12-07 | `feature/metrics-dashboard` — os quatro itens do F4 entregues juntos (seletor de período, dashboard por agente, dashboard agregado e a skill `dataviz` são o mesmo componente visto de ângulos diferentes) — **F4 completo**. Carregada a skill `dataviz` antes do primeiro gráfico (`choosing-a-form.md`/`color-formula.md`): job é "magnitude por categoria nominal, 1 série" → barras horizontais, mesmo hue (slot 1 azul, passo dark `#3987e5`) em todas as barras, sem legenda; specs de marca (barra ≤24px, ponta 4px só no lado do valor, grade hairline só vertical, tooltip por barra). Contraste do azul contra `bg-slate-900`/`-950` checado com `scripts/validate_palette.js` da skill (4.9:1 / 5.5:1). `MetricsPage.tsx` em `/metricas` substitui o placeholder: `DateRangePicker` (presets 7/30/90 dias + período customizado, UTC de propósito) + seletor "todos os agentes vs. um agente" escopando o mesmo `EventCountsChart.tsx`, que zero-enche os 6 tipos de evento conhecidos (`eventTypes.ts`) pra manter o eixo estável entre períodos, e sempre tem uma tabela (`<details>`) como fallback de acessibilidade. `metricsApi.ts` cobre os dois endpoints (`GET /v1/agents/{id}/metrics`, `GET /v1/tenants/me/metrics}`). **Decisão de biblioteca**: Recharts. 11 novos testes (zero-fill, UTC do seletor de período, tabela, troca de agente, troca de preset refletindo no range da query, erro). **Achado não bloqueante**: bundle de produção saltou de ~110KB pra ~230KB gzip com o Recharts — aceitável agora, code-splitting por rota é a saída se continuar crescendo, não antecipado. `npm run build`/`test`/`lint` passando (61 testes). |
| 2026-12-07 | `feature/evolution-channel` — os quatro itens da subseção Evolution do F5 entregues juntos (mesmo fluxo de UI, inseparáveis — mesmo critério do F1/F3). `EvolutionChannelPanel.tsx` numa nova seção "Canais" em `AgentDetailPage`: desabilitado com nota explicativa se `!provisioned`; "Conectar WhatsApp (Evolution)" inicia o pareamento (`POST`) e guarda o QR em estado local; `useQuery` com `refetchInterval` condicional faz o polling do `GET` a cada 3s até `OPEN`, parando sozinho depois; "Desconectar" (`DELETE`) com confirmação inline (mesmo padrão da remoção de agente). **Achado — limitação do backend, documentada, não corrigida aqui**: o `qr_code_base64` só vem uma vez, no `POST` — não tem como redescobrir depois de um reload, tratado com mensagem explícita em vez de tela quebrada. `evolutionApi.ts` inclui `toQrCodeDataUri` pra normalizar o prefixo `data:` URI (a Evolution às vezes devolve com, às vezes sem). 5 novos testes no painel (desabilitado sem provisionamento, QR → polling → `OPEN` de ponta a ponta, mensagem de limitação de reload, confirmação/cancelamento de desconexão, desconexão completa) + 1 teste de integração na tela de detalhe. `npm run build`/`test`/`lint` passando (67 testes). |
| 2026-12-07 | `feature/whatsapp-cloud-channel` (+ `feature/agent-response-whatsapp-channel-enabled` no `blobfish-api`) — os quatro itens da subseção WhatsApp Cloud do F5 entregues juntos — **F5 completo**. `metaEmbeddedSignup.ts`: shape dos eventos `WA_EMBEDDED_SIGNUP` (`FINISH`/`CANCEL`/`ERROR`) conferido contra a documentação oficial da Meta antes de implementar (mesmo padrão do `MetaGraphClient` no backend); combina dois canais assíncronos independentes (o `code` do callback do `FB.login`, `phone_number_id`/`waba_id` do evento `message`) que chegam em qualquer ordem. **Achado**: o roadmap original só previa `VITE_META_APP_ID`, mas o `FB.login()` também exige um `config_id` de uma configuração "Facebook Login for Business" separada — adicionado `VITE_META_CONFIG_ID`. `WhatsAppCloudChannelPanel.tsx` na seção "Canais": `422`/`409` tratados, sucesso invalida a query do agente (sem precisar de polling, diferente do Evolution). **Achado — gap no backend, corrigido lá antes de consumir aqui**: `WhatsAppChannelController` só tem `POST`, sem jeito de consultar status depois — `blobfish-api` passou a expor `whatsapp_channel_enabled` em `AgentResponse` em vez de criar um endpoint novo. **Achado de teste, o mais sutil da sessão**: um teste que nunca resolve nem rejeita sua própria promise deixa um listener de `message` pendurado no `window` (compartilhado entre testes do mesmo arquivo); um teste *seguinte* que despacha uma mensagem de erro aciona esse listener órfão e rejeita uma promise sem handler nenhum — "unhandled rejection" que fazia o `vitest run` sair com código 1 mesmo com todos os testes individualmente verdes. Corrigido com um `.catch(() => {})` de guarda nesse teste, não com contagem de ticks (tentativa inicial, não resolvia). 8 novos testes em `metaEmbeddedSignup` (parsing dos três eventos, resolução com os dois canais em qualquer ordem, cancelamento, erro) + 7 em `WhatsAppCloudChannelPanel`. `npm run build`/`test`/`lint` passando (82 testes, exit 0 limpo). |
| 2026-12-07 | `feature/error-and-loading-states` — primeiros dois itens do F6 entregues juntos (mesma mudança, consolidar primitivas de UI e aplicar em toda tela — separar em duas branches só duplicaria o mesmo conjunto de arquivos duas vezes). `lib/errorMessage.ts` (`getErrorMessage`) substitui sete funções de mapeamento de erro duplicadas (`LoginPage`, `RegisterPage`, `RegisterAgentPage`, `ProvisionAgentPage`, `EvolutionChannelPanel`, `WhatsAppCloudChannelPanel` e mais as três telas que só tinham mensagem genérica sem mapear por status: `AgentsListPage`/`AgentDetailPage`/`MetricsPage`). Decisão: "mensagem" em vez de "toast" — o padrão inline (`role="alert"`) já é estabelecido e acessível desde o F1, um sistema de toast global não foi pedido e seria escopo além do que o item exige. **Achado que virou um gap de UX real, fechado mesmo sem toast**: o redirecionamento automático pro `/login` em qualquer `401` (desde o F1) era silencioso; `sessionExpiredFlag.ts` (flag em `sessionStorage`, só no logout automático — não no "Sair" manual) + aviso na `LoginPage`. `LoadingMessage`/`EmptyMessage`/`ErrorMessage` unificam a classe Tailwind desses três estados, que antes variava sutilmente entre telas. **Achado**: `EvolutionChannelPanel` não tinha nenhum estado de carregamento inicial (tela em branco enquanto o primeiro `GET` de status estava em voo) — corrigido junto. 404 agora mostra "Não encontrado." em vez do fallback genérico de "tente novamente" (mapeamento mais correto, não um regressão — teste ajustado pra refletir isso). 13 novos testes (`getErrorMessage` com todos os status mapeados + overrides, flag de sessão expirada em logout automático vs. manual, aviso na `LoginPage`, loading inicial do Evolution). `npm run build`/`test`/`lint` passando (97 testes). |
| 2026-12-07 | `feature/vercel-deploy` — terceiro e último item do F6 — **F6 completo, roadmap F0–F6 encerrado**. Usuário escolheu Vercel entre as opções apresentadas (`AskUserQuestion`). `vercel.json` (`framework: vite` + `rewrites` pra `/index.html`) — sem isso, qualquer rota client-side acessada direto (ex. `/agentes/abc`) devolveria 404 do host estático antes do TanStack Router carregar; confirmado comparando com `vite preview`, que já faz esse fallback de SPA automaticamente em dev e por isso o problema não aparecia localmente. Sem mudança de build — Vercel detecta Vite sozinho. Conectar o repo à conta Vercel, configurar as env vars (`VITE_API_BASE_URL`/`VITE_META_APP_ID`/`VITE_META_CONFIG_ID`) e coordenar `BLOBFISH_CORS_ALLOWED_ORIGINS` com a URL gerada ficam documentados no item, mas são passos que exigem login numa conta Vercel — fora do alcance deste ambiente, registrados como próximos passos manuais do usuário. `npm run build`/`test`/`lint` passando (97 testes, sem testes novos — mudança é só de config de deploy). |
| 2026-12-07 | `fix/evolution-polling-stuck-after-disconnect` — bug encontrado testando o fluxo real na stack local containerizada: desconectar um pareamento Evolution que nunca chegou a `OPEN` (QR não escaneado) deixava o polling de status (`EvolutionChannelPanel`, `refetchInterval`) girando pra sempre, batendo 422 a cada 3s num endpoint que não existe mais. Causa: `query.state.data` do TanStack Query mantém o último valor bem-sucedido mesmo depois de um erro (não é limpo) — a condição do `refetchInterval` só checava `data.connectionState !== 'OPEN'`, nunca considerava que a query tinha entrado em erro, então o `CONNECTING` antigo "pendurado" continuava parecendo motivo válido pra continuar. Corrigido checando `query.state.status !== 'error'` também. **Achado relacionado, mesma causa raiz**: como `status` (os dados antigos) não era limpo no erro, a tela também renderizava ao mesmo tempo o botão "Conectar WhatsApp" (`pairingNotStarted`) e o bloco antigo de QR/"Desconectar" — os dois blocos de status agora exigem `!pairingNotStarted`. Reproduzido com um teste novo que desconecta uma sessão ainda em `CONNECTING` (os testes existentes só cobriam desconectar a partir de `OPEN`, onde o bug não se manifesta — por isso passavam os 97 testes anteriores sem pegar isso); confirmado falhando antes do fix, passando depois. `npm run build`/`test`/`lint` passando (98 testes, 1 novo). |
| 2026-12-07 | `feature/docker-local-stack` — fora do roadmap F0–F6 (que já estava encerrado), a pedido do usuário: rodar Bailey + blobfish-api + blobfish-frontend juntos localmente pra testar a integração antes do deploy na Vercel. `Dockerfile` (multi-stage, `node:22-alpine` build + `nginx:1.27-alpine` serve) + `docker/nginx.conf` (mesmo fallback de SPA do `vercel.json`, confirmado com build real + `docker run` + `curl` em rota profunda). **Achado, lendo o código de provisionamento do `blobfish-api` (`DockerCliBaileyProvisioner`/`AgentConfigFileGenerator`) pra responder a pergunta**: containerizar o próprio `blobfish-api` quebra o provisionamento automatizado (M2) de dois jeitos — (1) o `bot.yml` por agente é escrito num path do host e depois montado por volume via `docker` CLI; path só funciona se for o mesmo dos dois lados (clássico Docker-outside-of-Docker); (2) a porta livre é escolhida com `ServerSocket(0)` *dentro do próprio processo* e a URL devolvida é sempre `http://localhost:<porta>`, válido só se o processo estiver na mesma rede de portas do host (exige `--network host`, não confiável no Docker Desktop Windows/Mac). Documentado em `docs/DOCKER_LOCAL_STACK.md`: `blobfish-api` roda nativo nesse setup de teste local (mesma recomendação que já estava comentada no `docker-compose.yml` dele), Bailey e frontend containerizados. Sem testes automatizados novos (infra de desenvolvimento, não funcionalidade da aplicação) — validado manualmente com `docker build` + `docker run` + `curl` (200 na raiz e numa rota profunda, `VITE_API_BASE_URL` confirmada embutida no bundle). |
