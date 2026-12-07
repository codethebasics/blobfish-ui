// Fluxo "WhatsApp Embedded Signup" (Tech Provider) da Meta - shape dos
// eventos conferido contra a documentacao oficial
// (developers.facebook.com/docs/whatsapp/embedded-signup/implementation)
// antes de implementar, mesmo padrao do MetaGraphClient no blobfish-api.

export interface EmbeddedSignupResult {
  code: string
  phoneNumberId: string
  wabaId: string
}

export class EmbeddedSignupCancelledError extends Error {
  constructor() {
    super('Pareamento cancelado.')
    this.name = 'EmbeddedSignupCancelledError'
  }
}

interface WaEmbeddedSignupMessage {
  type: string
  event: 'FINISH' | 'CANCEL' | 'ERROR' | string
  data?: {
    phone_number_id?: string
    waba_id?: string
    error_message?: string
  }
}

/**
 * A doc oficial mostra event.data ja como objeto, mas o SDK da Meta em
 * outras versoes manda como string JSON - trata os dois formatos.
 */
export function parseEmbeddedSignupMessage(event: MessageEvent): WaEmbeddedSignupMessage | null {
  if (!event.origin.endsWith('facebook.com')) {
    return null
  }

  let payload: unknown = event.data
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload)
    } catch {
      return null
    }
  }

  if (
    typeof payload === 'object' &&
    payload !== null &&
    (payload as { type?: unknown }).type === 'WA_EMBEDDED_SIGNUP'
  ) {
    return payload as WaEmbeddedSignupMessage
  }
  return null
}

interface FacebookSdk {
  init: (params: { appId: string; version: string }) => void
  login: (
    callback: (response: { authResponse?: { code?: string } }) => void,
    options: Record<string, unknown>,
  ) => void
}

declare global {
  interface Window {
    FB?: FacebookSdk
    fbAsyncInit?: () => void
  }
}

let sdkLoadPromise: Promise<void> | null = null

function loadFacebookSdk(appId: string): Promise<void> {
  if (window.FB) {
    return Promise.resolve()
  }
  if (!sdkLoadPromise) {
    sdkLoadPromise = new Promise((resolve) => {
      window.fbAsyncInit = () => {
        window.FB!.init({ appId, version: 'v21.0' })
        resolve()
      }
      const script = document.createElement('script')
      script.src = 'https://connect.facebook.net/en_US/sdk.js'
      script.async = true
      script.defer = true
      document.body.appendChild(script)
    })
  }
  return sdkLoadPromise
}

/**
 * Abre o Embedded Signup da Meta e resolve quando os tres valores que o
 * backend precisa (code + phone_number_id + waba_id) estiverem disponiveis -
 * code vem do callback do FB.login, phone_number_id/waba_id vem do evento
 * WA_EMBEDDED_SIGNUP via window message, sao dois canais assincronos
 * independentes que chegam em qualquer ordem.
 */
export function launchWhatsAppSignup(
  appId: string,
  configId: string,
): Promise<EmbeddedSignupResult> {
  return loadFacebookSdk(appId).then(
    () =>
      new Promise<EmbeddedSignupResult>((resolve, reject) => {
        let code: string | null = null
        let phoneNumberId: string | null = null
        let wabaId: string | null = null
        let settled = false

        function finish() {
          window.removeEventListener('message', onMessage)
        }

        function tryResolve() {
          if (!settled && code && phoneNumberId && wabaId) {
            settled = true
            finish()
            resolve({ code, phoneNumberId, wabaId })
          }
        }

        function onMessage(event: MessageEvent) {
          const message = parseEmbeddedSignupMessage(event)
          if (!message || settled) {
            return
          }

          if (message.event === 'FINISH' && message.data?.phone_number_id && message.data.waba_id) {
            phoneNumberId = message.data.phone_number_id
            wabaId = message.data.waba_id
            tryResolve()
          } else if (message.event === 'CANCEL') {
            settled = true
            finish()
            reject(new EmbeddedSignupCancelledError())
          } else if (message.event === 'ERROR') {
            settled = true
            finish()
            reject(new Error(message.data?.error_message ?? 'Erro no Embedded Signup da Meta.'))
          }
        }

        window.addEventListener('message', onMessage)

        window.FB!.login(
          (response) => {
            if (settled) {
              return
            }
            if (response.authResponse?.code) {
              code = response.authResponse.code
              tryResolve()
            } else {
              settled = true
              finish()
              reject(new EmbeddedSignupCancelledError())
            }
          },
          {
            config_id: configId,
            response_type: 'code',
            override_default_response_type: true,
            extras: { setup: {} },
          },
        )
      }),
  )
}
