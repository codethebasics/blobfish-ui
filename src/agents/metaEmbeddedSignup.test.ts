import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  EmbeddedSignupCancelledError,
  launchWhatsAppSignup,
  parseEmbeddedSignupMessage,
} from './metaEmbeddedSignup'

function postFacebookMessage(data: unknown) {
  window.dispatchEvent(new MessageEvent('message', { origin: 'https://www.facebook.com', data }))
}

/**
 * launchWhatsAppSignup encadeia loadFacebookSdk().then(() => new Promise(...)) -
 * o addEventListener/FB.login so acontecem depois que essa promise interna
 * for de fato criada, o que so ocorre no proximo microtask apos a promise ja
 * resolvida de loadFacebookSdk. Precisa esperar isso antes de disparar
 * login/message, senao ninguem esta escutando ainda.
 */
function flushMicrotasks(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

describe('parseEmbeddedSignupMessage', () => {
  it('ignores messages from an origin other than facebook.com', () => {
    const event = new MessageEvent('message', {
      origin: 'https://evil.example.com',
      data: { type: 'WA_EMBEDDED_SIGNUP', event: 'FINISH' },
    })

    expect(parseEmbeddedSignupMessage(event)).toBeNull()
  })

  it('parses a message whose data is already an object (per the official docs sample)', () => {
    const event = new MessageEvent('message', {
      origin: 'https://www.facebook.com',
      data: {
        type: 'WA_EMBEDDED_SIGNUP',
        event: 'FINISH',
        data: { phone_number_id: '1', waba_id: '2' },
      },
    })

    expect(parseEmbeddedSignupMessage(event)).toEqual({
      type: 'WA_EMBEDDED_SIGNUP',
      event: 'FINISH',
      data: { phone_number_id: '1', waba_id: '2' },
    })
  })

  it('parses a message whose data is a JSON string (some SDK versions)', () => {
    const event = new MessageEvent('message', {
      origin: 'https://www.facebook.com',
      data: JSON.stringify({
        type: 'WA_EMBEDDED_SIGNUP',
        event: 'CANCEL',
        data: { current_step: 'X' },
      }),
    })

    expect(parseEmbeddedSignupMessage(event)?.event).toBe('CANCEL')
  })

  it('ignores unrelated postMessage traffic', () => {
    const event = new MessageEvent('message', {
      origin: 'https://www.facebook.com',
      data: { type: 'something_else' },
    })

    expect(parseEmbeddedSignupMessage(event)).toBeNull()
  })
})

describe('launchWhatsAppSignup', () => {
  let loginCallback: ((response: { authResponse?: { code?: string } }) => void) | undefined

  beforeEach(() => {
    loginCallback = undefined
    window.FB = {
      init: vi.fn(),
      login: vi.fn((callback) => {
        loginCallback = callback
      }),
    }
  })

  afterEach(() => {
    delete window.FB
  })

  it('resolves once both the login code and the FINISH message arrive, in either order', async () => {
    const promise = launchWhatsAppSignup('app-id', 'config-id')
    await flushMicrotasks()

    postFacebookMessage({
      type: 'WA_EMBEDDED_SIGNUP',
      event: 'FINISH',
      data: { phone_number_id: 'p1', waba_id: 'w1' },
    })
    loginCallback?.({ authResponse: { code: 'code-123' } })

    await expect(promise).resolves.toEqual({ code: 'code-123', phoneNumberId: 'p1', wabaId: 'w1' })
  })

  it('calls FB.login with the documented config_id/response_type options', async () => {
    // Essa promise nunca resolve nem rejeita aqui (nao disparamos
    // login/message) - o catch-guard evita que o listener de 'message' dela,
    // que fica pendurado no window ate o fim do teste, rejeite sem handler
    // se um teste seguinte neste arquivo despachar uma mensagem de ERROR.
    launchWhatsAppSignup('app-id', 'config-id').catch(() => {})
    await flushMicrotasks()

    expect(window.FB?.login).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        config_id: 'config-id',
        response_type: 'code',
        override_default_response_type: true,
      }),
    )
  })

  it('rejects with EmbeddedSignupCancelledError when the user cancels the login popup', async () => {
    const promise = launchWhatsAppSignup('app-id', 'config-id')
    promise.catch(() => {})
    await flushMicrotasks()

    loginCallback?.({})

    await expect(promise).rejects.toBeInstanceOf(EmbeddedSignupCancelledError)
  })

  it('rejects with the Meta error message on a CANCEL/ERROR message', async () => {
    const promise = launchWhatsAppSignup('app-id', 'config-id')
    promise.catch(() => {})
    await flushMicrotasks()

    postFacebookMessage({
      type: 'WA_EMBEDDED_SIGNUP',
      event: 'ERROR',
      data: { error_message: 'numero ja usado em outro WABA' },
    })

    await expect(promise).rejects.toThrow('numero ja usado em outro WABA')
  })
})
