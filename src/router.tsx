import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from '@tanstack/react-router'
import type { AuthContextValue } from './auth/auth-context'
import { Placeholder } from './components/Placeholder'
import { AuthenticatedLayout } from './layouts/AuthenticatedLayout'
import { AgentDetailPage } from './pages/AgentDetailPage'
import { AgentsListPage } from './pages/AgentsListPage'
import { LoginPage } from './pages/LoginPage'
import { MetricsPage } from './pages/MetricsPage'
import { ProvisionAgentPage } from './pages/ProvisionAgentPage'
import { RegisterAgentPage } from './pages/RegisterAgentPage'
import { RegisterPage } from './pages/RegisterPage'

interface RouterContext {
  auth: AuthContextValue
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: () => <Outlet />,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginPage,
})

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/registro',
  component: RegisterPage,
})

const authenticatedLayoutRoute = createRoute({
  id: '_authenticated',
  getParentRoute: () => rootRoute,
  beforeLoad: ({ context }) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({ to: '/login' })
    }
  },
  component: AuthenticatedLayout,
})

const dashboardRoute = createRoute({
  getParentRoute: () => authenticatedLayoutRoute,
  path: '/',
  component: () => <Placeholder title="Blobfish" />,
})

const agentsRoute = createRoute({
  getParentRoute: () => authenticatedLayoutRoute,
  path: '/agentes',
  component: AgentsListPage,
})

const newAgentRoute = createRoute({
  getParentRoute: () => authenticatedLayoutRoute,
  path: '/agentes/novo',
  component: RegisterAgentPage,
})

const provisionAgentRoute = createRoute({
  getParentRoute: () => authenticatedLayoutRoute,
  path: '/agentes/criar',
  component: ProvisionAgentPage,
})

const agentDetailRoute = createRoute({
  getParentRoute: () => authenticatedLayoutRoute,
  path: '/agentes/$agentId',
  component: AgentDetailPage,
})

const metricsRoute = createRoute({
  getParentRoute: () => authenticatedLayoutRoute,
  path: '/metricas',
  component: MetricsPage,
})

export const routeTree = rootRoute.addChildren([
  authenticatedLayoutRoute.addChildren([
    dashboardRoute,
    agentsRoute,
    newAgentRoute,
    provisionAgentRoute,
    agentDetailRoute,
    metricsRoute,
  ]),
  loginRoute,
  registerRoute,
])

export const router = createRouter({
  routeTree,
  context: {
    // Preenchido de verdade pelo `context` prop do RouterProvider em
    // main.tsx, a cada render, com o AuthContextValue atual.
    auth: undefined as unknown as AuthContextValue,
  },
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
