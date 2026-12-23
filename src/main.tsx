import { createRoot } from 'react-dom/client'
import './index.css'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Toaster } from "react-hot-toast";

import { routeTree } from './routeTree.gen'
import { queryClient } from './lib/query-client'
import { startAnalytics } from './lib/analytics'
import { useAuthStore } from './stores/auth-store'

// Create a new router instance

const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
  defaultStructuralSharing: true,
  defaultPreloadStaleTime: 0,
})

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

startAnalytics(router, () => useAuthStore.getState().isLoggedIn)

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <Toaster />
    <ReactQueryDevtools initialIsOpen={false} />
    <RouterProvider router={router} />
    <TanStackRouterDevtools router={router} />
  </QueryClientProvider>
)
