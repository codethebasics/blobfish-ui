import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiClient, setAuthToken, setUnauthorizedHandler } from './apiClient'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function textResponse(body: string, status: number): Response {
  return new Response(body, { status })
}

function emptyResponse(status: number): Response {
  return new Response(null, { status })
}

describe('apiClient', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    setAuthToken(null)
    setUnauthorizedHandler(null)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('resolves parsed JSON on success', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ id: '1' }))

    const result = await apiClient.get<{ id: string }>('/v1/agents/1')

    expect(result).toEqual({ id: '1' })
  })

  it('calls the configured base URL and method, defaulting to no Authorization header', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({}))

    await apiClient.get('/v1/agents')

    const [url, init] = vi.mocked(fetch).mock.calls[0]
    const headers = init?.headers as Headers
    expect(url).toBe('http://localhost:8080/v1/agents')
    expect(headers.has('Authorization')).toBe(false)
  })

  it('attaches Authorization once a token is set', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({}))
    setAuthToken('jwt-123')

    await apiClient.get('/v1/agents')

    const [, init] = vi.mocked(fetch).mock.calls[0]
    const headers = init?.headers as Headers
    expect(headers.get('Authorization')).toBe('Bearer jwt-123')
  })

  it('sends a JSON body with Content-Type on post', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ id: '1' }, 201))

    await apiClient.post('/v1/agents', { name: 'Agente 1' })

    const [, init] = vi.mocked(fetch).mock.calls[0]
    const headers = init?.headers as Headers
    expect(init?.body).toBe(JSON.stringify({ name: 'Agente 1' }))
    expect(headers.get('Content-Type')).toBe('application/json')
  })

  it('returns undefined for an empty body (e.g. 204 on delete)', async () => {
    vi.mocked(fetch).mockResolvedValue(emptyResponse(204))

    const result = await apiClient.delete('/v1/agents/1')

    expect(result).toBeUndefined()
  })

  it('throws ApiError with the backend message on a JSON error body', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ message: 'email ja cadastrado' }, 409))

    await expect(apiClient.post('/v1/auth/register', {})).rejects.toMatchObject({
      status: 409,
      message: 'email ja cadastrado',
    } satisfies Partial<ApiError>)
  })

  it('throws ApiError using the raw text when the backend body is plain text, not JSON', async () => {
    vi.mocked(fetch).mockResolvedValue(textResponse('agente nao provisionado', 422))

    await expect(apiClient.post('/v1/agents/1/channels/evolution', {})).rejects.toMatchObject({
      status: 422,
      message: 'agente nao provisionado',
    } satisfies Partial<ApiError>)
  })

  it('falls back to statusText when there is no body at all (e.g. 401/404)', async () => {
    vi.mocked(fetch).mockResolvedValue(emptyResponse(404))

    await expect(apiClient.get('/v1/agents/missing')).rejects.toMatchObject({
      status: 404,
    } satisfies Partial<ApiError>)
  })

  it('invokes the unauthorized handler and still throws on 401', async () => {
    vi.mocked(fetch).mockResolvedValue(emptyResponse(401))
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)

    await expect(apiClient.get('/v1/agents')).rejects.toBeInstanceOf(ApiError)
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('does not invoke the unauthorized handler on other error statuses', async () => {
    vi.mocked(fetch).mockResolvedValue(emptyResponse(409))
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)

    await expect(apiClient.get('/v1/agents')).rejects.toBeInstanceOf(ApiError)
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
