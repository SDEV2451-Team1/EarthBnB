import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, renderHook } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { AuthContext } from '../contexts/AuthContext'
import { NotificationContext } from '../contexts/NotificationContext'
import { PropertySearchFiltersProvider } from '../contexts/PropertySearchFiltersContext'

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

export function createAppWrapper({
  route = '/',
  user = null,
  logout = () => {},
  authValue,
  showToastNotification = () => {},
  queryClient = createTestQueryClient(),
} = {}) {
  return function AppWrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>
          <AuthContext.Provider value={authValue ?? { user, logout }}>
            <NotificationContext.Provider value={{ showToastNotification }}>
              <PropertySearchFiltersProvider>
                {children}
              </PropertySearchFiltersProvider>
            </NotificationContext.Provider>
          </AuthContext.Provider>
        </MemoryRouter>
      </QueryClientProvider>
    )
  }
}

export function renderWithApp(ui, options) {
  return render(ui, { wrapper: createAppWrapper(options) })
}

export function renderHookWithApp(hook, options) {
  return renderHook(hook, { wrapper: createAppWrapper(options) })
}
