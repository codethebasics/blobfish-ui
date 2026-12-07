import { describe, expect, it } from 'vitest'
import { ApiError } from './apiClient'
import { getErrorMessage } from './errorMessage'

describe('getErrorMessage', () => {
  it('maps 400 to a generic validation message (the backend default handler gives no detail)', () => {
    expect(getErrorMessage(new ApiError(400, 'Bad Request', undefined))).toBe(
      'Dados inválidos. Verifique os campos e tente novamente.',
    )
  })

  it('maps 401 to a session-expired message', () => {
    expect(getErrorMessage(new ApiError(401, 'Unauthorized', undefined))).toBe(
      'Sessão expirada. Faça login novamente.',
    )
  })

  it('maps 404 to a not-found message', () => {
    expect(getErrorMessage(new ApiError(404, 'Not Found', undefined))).toBe('Não encontrado.')
  })

  it('passes through the backend message on 409/422/502 when present', () => {
    expect(getErrorMessage(new ApiError(409, 'Esse email ja esta cadastrado', undefined))).toBe(
      'Esse email ja esta cadastrado',
    )
    expect(
      getErrorMessage(
        new ApiError(422, 'api_key_bailey invalida ou sem o escopo events:manage', undefined),
      ),
    ).toBe('api_key_bailey invalida ou sem o escopo events:manage')
    expect(
      getErrorMessage(new ApiError(502, 'Bailey recusou a assinatura do webhook', undefined)),
    ).toBe('Bailey recusou a assinatura do webhook')
  })

  it('falls back to a generic message on 409/422/502 without a backend message', () => {
    expect(getErrorMessage(new ApiError(409, '', undefined))).toBe(
      'Já existe um registro conflitante.',
    )
    expect(getErrorMessage(new ApiError(422, '', undefined))).toBe(
      'Não foi possível concluir a ação. Tente novamente em instantes.',
    )
  })

  it('lets a call site override the message for a specific status', () => {
    expect(
      getErrorMessage(new ApiError(401, '', undefined), {
        overrides: { 401: 'E-mail ou senha incorretos.' },
      }),
    ).toBe('E-mail ou senha incorretos.')
  })

  it('lets a call site override the generic fallback', () => {
    expect(
      getErrorMessage(new ApiError(500, '', undefined), { fallback: 'Não foi possível salvar.' }),
    ).toBe('Não foi possível salvar.')
  })

  it('uses the Error message for a non-ApiError error', () => {
    expect(getErrorMessage(new Error('falha de rede'))).toBe('falha de rede')
  })

  it('falls back to the generic message for anything else', () => {
    expect(getErrorMessage('qualquer coisa')).toBe(
      'Não foi possível concluir a ação. Tente novamente em instantes.',
    )
  })
})
