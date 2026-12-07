import { Link, Outlet, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useAuth } from '../auth/useAuth'

export function AuthenticatedLayout() {
  const auth = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    // Cobre tanto o clique em "Sair" quanto o logout automatico do apiClient
    // em qualquer 401 (setUnauthorizedHandler, via AuthProvider) - nenhum
    // dos dois navega por conta propria, so muda isAuthenticated.
    if (!auth.isAuthenticated) {
      navigate({ to: '/login' })
    }
  }, [auth.isAuthenticated, navigate])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <nav className="flex gap-4 text-sm font-medium">
          <Link
            to="/agentes"
            className="text-slate-300 hover:text-sky-400"
            activeProps={{ className: 'text-sky-400' }}
          >
            Agentes
          </Link>
          <Link
            to="/metricas"
            className="text-slate-300 hover:text-sky-400"
            activeProps={{ className: 'text-sky-400' }}
          >
            Métricas
          </Link>
        </nav>
        <button
          type="button"
          onClick={auth.logout}
          className="rounded-md border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
        >
          Sair
        </button>
      </header>
      <Outlet />
    </div>
  )
}
