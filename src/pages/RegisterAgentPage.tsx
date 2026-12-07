import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { registerAgent } from '../agents/agentsApi'
import { Button } from '../components/Button'
import { TextField } from '../components/form/TextField'
import { ApiError } from '../lib/apiClient'

function registerAgentErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // 422 (escopo insuficiente da api_key_bailey) e 502 (Bailey fora do ar/
    // recusou) ja vem com mensagem especifica em texto puro do backend.
    if (error.status === 422 || error.status === 502) {
      return error.message
    }
    if (error.status === 400) {
      return 'Dados inválidos. Verifique o nome, a URL e a chave de API.'
    }
  }
  return 'Não foi possível registrar o agente. Tente novamente em instantes.'
}

export function RegisterAgentPage() {
  const [name, setName] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [apiKeyBailey, setApiKeyBailey] = useState('')
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: () => registerAgent({ name, baseUrl, apiKeyBailey }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] })
      navigate({ to: '/agentes' })
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    mutation.mutate()
  }

  return (
    <main className="mx-auto max-w-md px-6 py-8 text-slate-100">
      <h1 className="mb-6 text-2xl font-semibold">Registrar agente existente</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          id="name"
          label="Nome"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          id="baseUrl"
          label="URL da Bailey"
          type="url"
          placeholder="https://bailey.suaempresa.com"
          required
          value={baseUrl}
          onChange={(event) => setBaseUrl(event.target.value)}
        />
        <TextField
          id="apiKeyBailey"
          label="Chave de API da Bailey"
          type="password"
          autoComplete="off"
          required
          value={apiKeyBailey}
          onChange={(event) => setApiKeyBailey(event.target.value)}
        />
        {mutation.isError && (
          <p role="alert" className="text-sm text-red-400">
            {registerAgentErrorMessage(mutation.error)}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? 'Registrando...' : 'Registrar agente'}
        </Button>
      </form>
    </main>
  )
}
