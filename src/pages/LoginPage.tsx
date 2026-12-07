import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { login } from '../auth/authApi'
import { consumeSessionExpiredFlag } from '../auth/sessionExpiredFlag'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/Button'
import { ErrorMessage } from '../components/ErrorMessage'
import { TextField } from '../components/form/TextField'
import { getErrorMessage } from '../lib/errorMessage'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Lido uma unica vez, no mount: consumeSessionExpiredFlag ja limpa a flag,
  // entao um reload desta pagina nao mostra o aviso de novo.
  const [showSessionExpired] = useState(() => consumeSessionExpiredFlag())
  const auth = useAuth()
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: () => login(email, password),
    onSuccess: (data) => {
      // flushSync: o router le `context.auth` do proprio componente React
      // (RouterProvider `context` prop); sem isso, o beforeLoad do navigate()
      // roda antes do re-render do AuthProvider propagar o novo token, e o
      // guard manda de volta pro /login.
      flushSync(() => {
        auth.login(data.token)
      })
      navigate({ to: '/' })
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    mutation.mutate()
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-lg border border-slate-800 bg-slate-900/50 p-8"
      >
        <h1 className="text-2xl font-semibold">Entrar</h1>
        {showSessionExpired && !mutation.isError && (
          <p className="text-sm text-amber-400">Sua sessão expirou. Entre novamente.</p>
        )}
        <TextField
          id="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <TextField
          id="password"
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {mutation.isError && (
          <ErrorMessage>
            {getErrorMessage(mutation.error, { overrides: { 401: 'E-mail ou senha incorretos.' } })}
          </ErrorMessage>
        )}
        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? 'Entrando...' : 'Entrar'}
        </Button>
        <p className="text-sm text-slate-400">
          Ainda não tem conta?{' '}
          <Link to="/registro" className="text-sky-400 hover:underline">
            Criar conta
          </Link>
        </p>
      </form>
    </main>
  )
}
