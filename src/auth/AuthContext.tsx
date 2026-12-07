import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setAuthToken, setUnauthorizedHandler } from '../lib/apiClient'
import { AuthContext, STORAGE_KEY, type AuthContextValue, type AuthState } from './auth-context'
import { decodeJwt } from './jwt'
import { markSessionExpired } from './sessionExpiredFlag'

interface AuthClaims {
  tenant_id: string
  role: string
}

const EMPTY_STATE: AuthState = { token: null, tenantId: null, role: null }

function buildState(token: string | null): AuthState {
  if (!token) {
    return EMPTY_STATE
  }
  try {
    const claims = decodeJwt<AuthClaims>(token)
    return { token, tenantId: claims.tenant_id, role: claims.role }
  } catch {
    sessionStorage.removeItem(STORAGE_KEY)
    return EMPTY_STATE
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() =>
    buildState(sessionStorage.getItem(STORAGE_KEY)),
  )

  useEffect(() => {
    setAuthToken(state.token)
  }, [state.token])

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    setState(EMPTY_STATE)
  }, [])

  useEffect(() => {
    // Distinto do "Sair" manual: so aqui marcamos a flag, pra LoginPage saber
    // mostrar "sua sessao expirou" em vez de nada (gap do F0/F1, fechado no F6).
    function onUnauthorized() {
      markSessionExpired()
      logout()
    }
    setUnauthorizedHandler(onUnauthorized)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const login = useCallback((token: string) => {
    sessionStorage.setItem(STORAGE_KEY, token)
    setState(buildState(token))
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, isAuthenticated: state.token !== null, login, logout }),
    [state, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
