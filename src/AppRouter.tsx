import { RouterProvider } from '@tanstack/react-router'
import { useAuth } from './auth/useAuth'
import { router } from './router'

export function AppRouter() {
  const auth = useAuth()
  return <RouterProvider router={router} context={{ auth }} />
}
