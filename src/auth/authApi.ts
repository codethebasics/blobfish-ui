import { apiClient } from '../lib/apiClient'

export interface LoginResponse {
  token: string
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return apiClient.post<LoginResponse>('/v1/auth/login', { email, password })
}

export function register(
  tenantName: string,
  email: string,
  password: string,
): Promise<LoginResponse> {
  return apiClient.post<LoginResponse>('/v1/auth/register', {
    tenant_name: tenantName,
    email,
    password,
  })
}
