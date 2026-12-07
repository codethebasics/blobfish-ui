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
  `blobfish-api`.
- Este documento é só o roadmap — scaffolding de código fica para
  quando a implementação de fato começar (F0).

## Decisões pendentes (abrir quando chegar a hora, não antecipar)

- TypeScript vs JS puro — recomendo TypeScript dado o número de
  formatos de payload (agentes, canais, métricas), mas não decidido.
- Biblioteca de data-fetching/estado de servidor (ex. TanStack Query)
  vs fetch manual — decidir no F0, junto com a primeira chamada real.
- Hospedagem do estático (Vercel/Netlify/Nginx no mesmo host da
  Bailey/Blobfish) — decidir perto do deploy (F6).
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
- Guardar o JWT em memória (contexto React); avaliar `sessionStorage`
  só pra sobreviver reload de página — evitar `localStorage` puro por
  risco de XSS (decisão a confirmar com o time ao implementar o F1).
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

---

## F0 — Setup do projeto

- [ ] Scaffold Vite + React (+ TypeScript, se confirmado).
- [ ] Cliente HTTP único (`apiClient`), base URL configurável por env
      (`VITE_API_BASE_URL`), injeção automática do header
      `Authorization`, tratamento central de `401`.
- [ ] Contexto de autenticação (`AuthProvider`) guardando
      `{ token, tenantId, role }` decodificado do JWT.
- [ ] Roteamento: rotas públicas (`/login`, `/registro`) e protegidas
      (layout autenticado).
- [ ] Decisão registrada: TypeScript + lib de data-fetching (ver
      "Decisões pendentes" acima).

## F1 — Autenticação e shell do painel

Cobre `POST /v1/auth/login`, `POST /v1/auth/register`.

- [ ] Tela de login (email/senha) → salva JWT, redireciona pro painel.
- [ ] Tela de cadastro self-service (nome do tenant, email, senha mín.
      8 caracteres) → auto-login após `201`, mesmo formato de resposta
      do login. Tratar `409` (email duplicado) e `400` (validação) com
      mensagens claras — não um erro genérico.
- [ ] Layout autenticado (navegação: Agentes, Métricas).
- [ ] Logout — só limpa o contexto local, sem chamada ao servidor
      (JWT é stateless).

## F2 — Gestão de agentes (registro manual)

Cobre `POST /v1/agents` (modo registro manual), `GET /v1/agents`,
`GET /v1/agents/{id}`, `DELETE /v1/agents/{id}`.

- [ ] Lista de agentes do tenant logado (nome, status, tipo:
      registrado vs. provisionado).
- [ ] Formulário "Registrar agente existente" (`base_url` +
      `api_key_bailey`) — tratar erro de validação de escopo
      insuficiente da Bailey com mensagem específica.
- [ ] Tela de detalhe do agente.
- [ ] Ação de remover agente, com confirmação explícita — a remoção é
      destrutiva do lado do backend (cancela webhook e/ou desprovisiona
      o container).

## F3 — Provisionamento automatizado (BYOK)

Cobre `POST /v1/agents` (modo provisionar).

- [ ] Formulário "Criar agente novo" — nome + `anthropic_api_key`/
      `openai_api_key` (BYOK, `docs/adr/0001-...md` do backend).
      Campos write-only na UI: nunca reexibidos depois de enviados.
- [ ] Estado de carregamento explícito e realista: provisionar sobe
      container + healthcheck + smoke test numa única chamada
      síncrona — pode demorar, não tratar como instantâneo.
- [ ] Tratamento do estado `FAILED` (smoke test falhou, mas a
      instância já existe e já está assinada) — distinto visualmente
      de "conectado", com uma ação possível (ex. remover e tentar de
      novo).

## F4 — Métricas

Cobre `GET /v1/agents/{agentId}/metrics?from=&to=`,
`GET /v1/tenants/me/metrics?from=&to=`.

- [ ] Seletor de período (`from`/`to`).
- [ ] Dashboard por agente: contagem por tipo de evento
      (`lead.qualified`, `conversation.closed`,
      `handoff.requested`/`handoff.released`, `kb.miss`,
      `reply.generated` — catálogo em `ARCHITECTURE.md` seção 5 do
      backend).
- [ ] Dashboard agregado do tenant (todos os agentes).
- [ ] Usar a skill `dataviz` deste ambiente ao desenhar os gráficos,
      pra manter paleta e acessibilidade consistentes.

## F5 — Conexão de canal

### Evolution (WhatsApp self-hosted)

Cobre `POST|GET|DELETE /v1/agents/{id}/channels/evolution`.

- [ ] Ação "Conectar WhatsApp (Evolution)" no detalhe do agente — só
      habilitada se `agent.provisioned === true` (backend devolve
      `422` senão).
- [ ] Exibição do QR code (`qr_code_base64` devolvido no `POST`).
- [ ] Polling do `GET` até o status `OPEN` (o backend já reconfigura o
      container na primeira detecção — a UI só reflete o status, não
      dispara nada além do polling).
- [ ] Ação de desconectar (`DELETE`), com aviso de que um pareamento
      novo será necessário depois.

### WhatsApp Cloud API (Embedded Signup da Meta)

Cobre `POST /v1/agents/{id}/channels/whatsapp-cloud`.

- [ ] Integrar o SDK JS da Meta (Embedded Signup) — botão "Conectar
      WhatsApp Cloud", captura do evento `WA_EMBEDDED_SIGNUP` (devolve
      `code`, `phone_number_id`, `waba_id` direto no frontend — não é
      descoberto pelo backend via Graph API).
- [ ] `POST` desses três valores pro backend — conclusão é síncrona
      (sem polling, diferente do Evolution).
- [ ] Tratar `422`/`409` (agente não provisionado / número já
      conectado).
- [ ] Pré-requisito a resolver no F0/F5: de onde o frontend lê o App
      ID público da Meta pra carregar o SDK (env própria do frontend —
      o `app-secret` do backend nunca deve ser exposto aqui).

## F6 — Transversais / polish

- [ ] Padrão único de erro de API → toast/mensagem, mapeando
      `400`/`401`/`404`/`409`/`422` de forma consistente em todas as
      telas acima.
- [ ] Loading/empty states consistentes entre telas.
- [ ] Deploy do estático (hospedagem — ver "Decisões pendentes") +
      coordenação do `BLOBFISH_CORS_ALLOWED_ORIGINS` por ambiente
      (dev/staging/prod).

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
