# Rodando Bailey + blobfish-api + blobfish-frontend localmente (pré-deploy)

Objetivo: testar a aplicação integrada de ponta a ponta antes do deploy do
frontend na Vercel. As três peças rodam juntas, mas **nem todas
containerizadas** — a razão é explicada abaixo e vem de uma limitação real
do `BaileyProvisioner` (provisionamento automatizado, M2 do blobfish-api),
não de preferência.

## Por que blobfish-api roda nativo, não containerizado

`DockerCliBaileyProvisioner` (blobfish-api) não usa uma lib Java de Docker —
ele chama o binário `docker` do **host** via subprocess (`ProcessBuilder`),
pra criar/derrubar containers isolados de Bailey por agente (Postgres +
app, rede própria). Isso funciona sem ajuste nenhum quando blobfish-api
roda nativo, com acesso direto ao Docker Desktop do host. Containerizar o
próprio blobfish-api pra isso expõe dois problemas sem solução simples:

1. **Path do `bot.yml` por agente.** `AgentConfigFileGenerator` escreve o
   arquivo de config de cada agente num diretório do host
   (`blobfish.provisioning.agent-config-directory`) e depois pede pro
   Docker montar esse mesmo path por volume (`-v <path>:/config/bot.yml:ro`)
   no container novo da Bailey. Se blobfish-api estiver containerizado, o
   `docker` CLI dentro dele fala com o daemon do HOST (via
   `/var/run/docker.sock` montado) pra criar esse container — mas o volume
   mount também é resolvido pelo daemon do HOST, não pelo container do
   blobfish-api. Ou seja, o path só funciona se for o mesmo nos dois lados
   (clássico problema de Docker-outside-of-Docker): seria preciso montar o
   mesmo diretório do host no mesmo path dentro do container do
   blobfish-api, pra que o que ele escreve e o que ele manda montar sejam
   literalmente o mesmo arquivo do ponto de vista do daemon.
2. **Portas e `localhost`.** `DockerCliBaileyProvisioner.provision()` acha
   uma porta livre com `new ServerSocket(0)` *dentro do próprio processo*
   do blobfish-api e devolve `http://localhost:<porta>` como URL da Bailey
   provisionada — URL que o próprio blobfish-api usa depois pra falar com
   essa Bailey. Isso só é válido se blobfish-api estiver na mesma rede de
   portas do host. Containerizado (sem `--network host`), a porta "livre"
   dentro do container pode já estar ocupada no host, e `localhost` dentro
   do container não é o host — seria preciso `--network host`, que o Docker
   Desktop (Windows/Mac, inclusive via WSL2) não garante de forma
   confiável.

O próprio `blobfish-api/docker/docker-compose.yml` já documenta isso (o
mount do socket vem comentado, com a mesma observação). Esse local-stack
segue a mesma recomendação: blobfish-api nativo pra exercitar o
provisionamento automatizado (F3 do frontend) sem contornar nenhum dos dois
problemas acima.

## Passo a passo

### 1. Bailey (pelo menos uma instância "manual", pro fluxo M1 de registro)

```bash
cd ../../bailey/bailey/docker
cp .env.example .env
# preencha DB_PASSWORD, ANTHROPIC_API_KEY, OPENAI_API_KEY,
# BAILEY_SECURITY_BOOTSTRAP_API_KEY (ver docs/PROVISIONING_RUNBOOK.md)
docker compose --env-file .env -f docker-compose.yml up -d
```

Confirma em `http://localhost:8080/actuator/health`.

### 2. blobfish-api — nativo, não containerizado

```bash
cd ../../blobfish-api
# .env ou export direto no shell - os nomes de propriedade batem com
# blobfish.provisioning.* via binding relaxado do Spring:
export DB_URL=jdbc:postgresql://localhost:5433/blobfish   # ou H2/outro Postgres local
export DB_USERNAME=blobfish
export DB_PASSWORD=...
export BLOBFISH_JWT_SECRET=$(openssl rand -hex 32)
export BLOBFISH_ENCRYPTION_KEY=$(openssl rand -hex 32)
export BLOBFISH_CALLBACK_BASE_URL=http://localhost:8090
export BLOBFISH_CORS_ALLOWED_ORIGINS=http://localhost:5173
export BLOBFISH_BAILEY_IMAGE_REPOSITORY=ghcr.io/codethebasics/bailey
export BLOBFISH_BAILEY_IMAGE_TAG=develop
export BLOBFISH_AGENT_CONFIG_DIR=/caminho/absoluto/no/host/para/configs
./mvnw spring-boot:run
```

Rodando nativo, o `docker` CLI chamado pelo `BaileyProvisioner` é o mesmo
Docker Desktop usado nos outros passos — nenhum socket extra, nenhum path
duplicado. `BLOBFISH_CORS_ALLOWED_ORIGINS` precisa bater com a origem de
onde o frontend containerizado vai ser servido (porta do passo 3).

### 3. blobfish-frontend containerizado

```bash
cd docker
docker compose build --build-arg VITE_API_BASE_URL=http://localhost:8090
docker compose up -d
```

Abre em `http://localhost:5173`. O browser (não o container nginx) é quem
faz as chamadas pra `VITE_API_BASE_URL` — por isso `localhost:8090` funciona
mesmo com o frontend dentro de um container: é o navegador do host
resolvendo, igual a rodar `npm run dev` direto.

Pra trocar a porta publicada do frontend: `FRONTEND_PORT=5174 docker compose up -d`.
Pra testar WhatsApp Cloud API (F5), passe também `VITE_META_APP_ID` e
`VITE_META_CONFIG_ID` no `build`.

### 4. Validar o fluxo completo

- Registro/login no frontend → blobfish-api (nativo).
- Registrar agente manualmente (M1) apontando pra Bailey do passo 1.
- Provisionar agente novo via BYOK (F3/M2) → blobfish-api cria um container
  de Bailey novo no Docker do host, nativamente, sem os dois problemas
  acima.
- Métricas (F4) e canais (F5) consumindo a mesma blobfish-api.

## Resumindo o que fica containerizado

| Serviço | Containerizado? |
|---|---|
| Bailey (pelo menos uma instância manual) | Sim (`bailey/bailey/docker`) |
| Bailey (instâncias provisionadas via BYOK) | Sim, automaticamente, pelo `BaileyProvisioner` |
| blobfish-api | **Não** — nativo, de propósito (ver acima) |
| blobfish-frontend | Sim (`blobfish-frontend/docker`) |
