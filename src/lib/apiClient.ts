const DEFAULT_BASE_URL = 'http://localhost:8080'

function baseUrl(): string {
  return import.meta.env.VITE_API_BASE_URL ?? DEFAULT_BASE_URL
}

/**
 * O blobfish-api nao tem um formato de erro unico (ApiExceptionHandler.java):
 * 401/404 nao tem corpo, alguns 409/422/502 devolvem texto puro (nao JSON),
 * e erros de validacao (400) caem no handler padrao do Spring (JSON, mas sem
 * campo "message" garantido). extractMessage cobre os tres casos.
 */
export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(status: number, message: string, body: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

let authToken: string | null = null

export function setAuthToken(token: string | null): void {
  authToken = token
}

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) {
    return undefined
  }
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function extractMessage(body: unknown, response: Response): string {
  if (typeof body === 'string' && body.length > 0) {
    return body
  }
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message?: unknown }).message
    if (typeof message === 'string' && message.length > 0) {
      return message
    }
  }
  return response.statusText || `Erro ${response.status}`
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`)
  }

  const response = await fetch(`${baseUrl()}${path}`, { ...options, headers })
  const body = await parseBody(response)

  if (!response.ok) {
    if (response.status === 401) {
      unauthorizedHandler?.()
    }
    throw new ApiError(response.status, extractMessage(body, response), body)
  }

  return body as T
}

function toJsonBody(body: unknown): string | undefined {
  return body !== undefined ? JSON.stringify(body) : undefined
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: toJsonBody(body) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: toJsonBody(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
