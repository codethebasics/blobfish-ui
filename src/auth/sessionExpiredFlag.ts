const KEY = 'blobfish.auth.session-expired'

/** Marca que a sessao caiu por causa de um 401 automatico (nao um "Sair" manual). */
export function markSessionExpired(): void {
  sessionStorage.setItem(KEY, 'true')
}

/** Le e limpa a flag de uma vez - a tela de login mostra o aviso uma unica vez. */
export function consumeSessionExpiredFlag(): boolean {
  const expired = sessionStorage.getItem(KEY) === 'true'
  sessionStorage.removeItem(KEY)
  return expired
}
