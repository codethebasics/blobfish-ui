import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { register } from '../auth/authApi'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/Button'
import { ErrorMessage } from '../components/ErrorMessage'
import { TextField } from '../components/form/TextField'
import { getErrorMessage } from '../lib/errorMessage'

const MIN_PASSWORD_LENGTH = 8

export function RegisterPage() {
  const [tenantName, setTenantName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const auth = useAuth()
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: () => register(tenantName, email, password),
    onSuccess: (data) => {
      // Mesmo motivo do LoginPage: forca o re-render do AuthProvider antes
      // do navigate(), senao o beforeLoad ve o context.auth antigo.
      flushSync(() => {
        auth.login(data.token)
      })
      navigate({ to: '/' })
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < MIN_PASSWORD_LENGTH) {
      setValidationError(`A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
      return
    }
    setValidationError(null)
    mutation.mutate()
  }

  const errorMessage =
    validationError ??
    (mutation.isError
      ? getErrorMessage(mutation.error, {
          overrides: { 400: 'Dados inválidos. Verifique o nome da empresa, e-mail e senha.' },
          fallback: 'Não foi possível criar a conta. Tente novamente em instantes.',
        })
      : null)

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-lg border border-slate-800 bg-slate-900/50 p-8"
      >
        <h1 className="text-2xl font-semibold">Criar conta</h1>
        <TextField
          id="tenantName"
          label="Nome da empresa"
          autoComplete="organization"
          required
          value={tenantName}
          onChange={(event) => setTenantName(event.target.value)}
        />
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
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {errorMessage && <ErrorMessage>{errorMessage}</ErrorMessage>}
        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? 'Criando conta...' : 'Criar conta'}
        </Button>
        <p className="text-sm text-slate-400">
          Já tem conta?{' '}
          <Link to="/login" className="text-sky-400 hover:underline">
            Entrar
          </Link>
        </p>
      </form>
    </main>
  )
}
