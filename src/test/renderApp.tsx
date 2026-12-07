import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { useState } from 'react'
import { AuthProvider } from '../auth/AuthContext'
import { STORAGE_KEY } from '../auth/auth-context'
import { useAuth } from '../auth/useAuth'
import { routeTree } from '../router'
import { fakeJwt } from './fakeJwt'

function Root({ initialPath }: { initialPath: string }) {
  const auth = useAuth()
  const [router] = useState(() =>
    createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: [initialPath] }),
      context: { auth },
    }),
  )
  return <RouterProvider router={router} context={{ auth }} />
}

/** Monta a arvore real (AuthProvider + router de verdade) pra testes end-to-end de UI. */
export function renderApp(initialPath: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Root initialPath={initialPath} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

/** Pre-popula a sessao antes do render, pra testar telas que exigem autenticacao. */
export function loginAs(claims: Record<string, unknown>) {
  sessionStorage.setItem(STORAGE_KEY, fakeJwt(claims))
}
