import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { loginAs, renderApp } from './test/renderApp'

describe('app routing', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  it('redirects an unauthenticated visitor from / to /login', async () => {
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('renders the dashboard at / for an authenticated visitor', async () => {
    loginAs({ tenant_id: 'tenant-1', role: 'OPERATOR' })
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Blobfish' })).toBeInTheDocument()
  })

  it('renders the login page at /login without requiring auth', async () => {
    renderApp('/login')

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('renders the registration page at /registro without requiring auth', async () => {
    renderApp('/registro')

    expect(await screen.findByRole('heading', { name: 'Criar conta' })).toBeInTheDocument()
  })
})
