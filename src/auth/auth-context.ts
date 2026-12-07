import { createContext } from 'react'

export const STORAGE_KEY = 'blobfish.auth.token'

export interface AuthState {
  token: string | null
  tenantId: string | null
  role: string | null
}

export interface AuthContextValue extends AuthState {
  isAuthenticated: boolean
  login: (token: string) => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
