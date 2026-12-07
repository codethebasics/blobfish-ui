import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { provisionAgent } from '../agents/agentsApi'
import { Button } from '../components/Button'
import { ErrorMessage } from '../components/ErrorMessage'
import { TextField } from '../components/form/TextField'
import { getErrorMessage } from '../lib/errorMessage'

export function ProvisionAgentPage() {
  const [name, setName] = useState('')
  const [anthropicApiKey, setAnthropicApiKey] = useState('')
  const [openAiApiKey, setOpenAiApiKey] = useState('')
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: () => provisionAgent({ name, anthropicApiKey, openAiApiKey }),
    onSuccess: (agent) => {
      navigate({ to: '/agentes/$agentId', params: { agentId: agent.id } })
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    mutation.mutate()
  }

  return (
    <main className="mx-auto max-w-md px-6 py-8 text-slate-100">
      <h1 className="mb-2 text-2xl font-semibold">Criar agente novo</h1>
      <p className="mb-6 text-sm text-slate-400">
        Provisiona uma instância nova da Bailey pra você (BYOK). Suas chaves de IA não são
        reexibidas depois de enviadas.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          id="name"
          label="Nome"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          id="anthropicApiKey"
          label="Chave de API da Anthropic"
          type="password"
          autoComplete="off"
          required
          value={anthropicApiKey}
          onChange={(event) => setAnthropicApiKey(event.target.value)}
        />
        <TextField
          id="openAiApiKey"
          label="Chave de API da OpenAI"
          type="password"
          autoComplete="off"
          required
          value={openAiApiKey}
          onChange={(event) => setOpenAiApiKey(event.target.value)}
        />
        {mutation.isError && (
          <ErrorMessage>
            {getErrorMessage(mutation.error, {
              overrides: { 400: 'Dados inválidos. Verifique o nome e as chaves de API.' },
              fallback: 'Não foi possível criar o agente. Tente novamente em instantes.',
            })}
          </ErrorMessage>
        )}
        {mutation.isPending && (
          <p className="text-sm text-slate-400">
            Provisionando sua instância... isso pode levar até um minuto (criando o container,
            verificando a saúde e testando a conexão com a IA). Não feche esta página.
          </p>
        )}
        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? 'Provisionando...' : 'Criar agente'}
        </Button>
      </form>
    </main>
  )
}
