function base64UrlDecode(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/** Apenas decodifica o payload - nao verifica assinatura (nao e papel do cliente). */
export function decodeJwt<T>(token: string): T {
  const [, payload] = token.split('.')
  if (!payload) {
    throw new Error('JWT invalido: sem payload')
  }
  return JSON.parse(base64UrlDecode(payload)) as T
}
