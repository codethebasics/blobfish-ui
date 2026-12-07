import { ApiError } from './apiClient'

const DEFAULT_FALLBACK = 'Não foi possível concluir a ação. Tente novamente em instantes.'
const DEFAULT_BAD_REQUEST = 'Dados inválidos. Verifique os campos e tente novamente.'
const DEFAULT_NOT_FOUND = 'Não encontrado.'
const DEFAULT_CONFLICT = 'Já existe um registro conflitante.'
const DEFAULT_SESSION_EXPIRED = 'Sessão expirada. Faça login novamente.'

export interface ErrorMessageOptions {
  /** Mensagem especifica por status, sobrescreve o mapeamento padrao abaixo. */
  overrides?: Partial<Record<number, string>>
  /** Mensagem padrao quando o backend nao manda uma (400 sempre, 422/502/409 sem corpo). */
  fallback?: string
}

/**
 * Mapeamento unico de erro de API (F6) - antes cada tela reimplementava sua
 * propria logica de "qual mensagem mostrar pra qual status". A regra:
 * 422/409/502 normalmente vem com uma mensagem especifica e legivel do
 * backend (texto puro ou JSON com "message" - ver apiClient.ts) e e
 * reaproveitada; 400 cai no handler padrao do Spring, que nao garante corpo
 * com mensagem, entao usa um fallback generico; 401/404 tem textos fixos.
 */
export function getErrorMessage(error: unknown, options: ErrorMessageOptions = {}): string {
  if (error instanceof ApiError) {
    const override = options.overrides?.[error.status]
    if (override) {
      return override
    }

    switch (error.status) {
      case 400:
        return DEFAULT_BAD_REQUEST
      case 401:
        return DEFAULT_SESSION_EXPIRED
      case 404:
        return DEFAULT_NOT_FOUND
      case 409:
        return error.message || DEFAULT_CONFLICT
      case 422:
      case 502:
        return error.message || options.fallback || DEFAULT_FALLBACK
      default:
        return options.fallback ?? DEFAULT_FALLBACK
    }
  }

  if (error instanceof Error) {
    return error.message
  }

  return options.fallback ?? DEFAULT_FALLBACK
}
