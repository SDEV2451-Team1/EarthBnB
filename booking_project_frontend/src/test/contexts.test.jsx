import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../contexts/AuthContext'
import { NotificationProvider } from '../contexts/NotificationContext'
import useAuth from '../hooks/useAuth'
import useNotification from '../hooks/useNotification'
import { createTestQueryClient } from './test-utils'

const authApi = vi.hoisted(() => ({
  fetchMe: vi.fn(),
  loginUser: vi.fn(),
  refreshToken: vi.fn(),
}))
vi.mock('../api/auth', () => ({
  fetchMe: authApi.fetchMe,
  loginUser: authApi.loginUser,
  refreshToken: authApi.refreshToken,
}))

function AuthControls() {
  const { user, login, logout, loginError, refresh } = useAuth()
  const [refreshError, setRefreshError] = useState('')

  async function handleRefresh() {
    try {
      await refresh()
    } catch (error) {
      setRefreshError(error.message)
    }
  }

  return (
    <div>
      <p>{user ? `${user.username}:${user.role}` : 'Signed out'}</p>
      <p>{loginError?.message}</p>
      <p>{refreshError}</p>
      <button
        onClick={() => login({ username: 'renter', password: 'pass' }).catch(() => {})}
      >
        Log in
      </button>
      <button onClick={logout}>Log out</button>
      <button onClick={handleRefresh}>Refresh token</button>
    </div>
  )
}

function NotificationControls() {
  const { showToastNotification } = useNotification()
  return (
    <button onClick={() => showToastNotification('Saved!', 'success')}>
      Show notification
    </button>
  )
}

describe('context providers', () => {
  beforeEach(() => {
    authApi.fetchMe.mockReset()
    authApi.loginUser.mockReset()
    authApi.refreshToken.mockReset()
  })

  it('restores a user, logs in, and clears stored authentication on logout', async () => {
    const token = `header.${btoa(JSON.stringify({ user_id: 23 }))}.signature`
    localStorage.setItem('earthbnb_user_id', '6')
    localStorage.setItem('earthbnb_username', 'Returning')
    localStorage.setItem('earthbnb_role', 'host')
    authApi.loginUser.mockResolvedValue({
      ok: true,
      json: async () => ({ access: token, refresh: 'refresh-token' }),
    })
    authApi.fetchMe.mockResolvedValue({
      ok: true,
      json: async () => ({ username: 'renter', role: 'guest' }),
    })

    const queryClient = createTestQueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AuthControls />
        </AuthProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByText('Returning:host')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await waitFor(() => expect(screen.getByText('renter:guest')).toBeInTheDocument())
    expect(localStorage.getItem('earthbnb_access')).toBe(token)
    expect(localStorage.getItem('earthbnb_refresh')).toBe('refresh-token')

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    await waitFor(() => expect(screen.getByText('Signed out')).toBeInTheDocument())
    expect(localStorage.getItem('earthbnb_access')).toBeNull()
    expect(localStorage.getItem('earthbnb_user_id')).toBeNull()
  })

  it('shows and dismisses notifications from the provider', () => {
    render(
      <NotificationProvider>
        <NotificationControls />
      </NotificationProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Show notification' }))
    expect(screen.getByText('Saved!')).toBeInTheDocument()
    expect(screen.getByText('Saved!').parentElement).toHaveClass('alert-success')

    fireEvent.click(screen.getByRole('button', { name: 'X' }))
    expect(screen.queryByText('Saved!')).not.toBeInTheDocument()
  })

  it('displays login errors and reports a failed token refresh', async () => {
    localStorage.setItem('earthbnb_refresh', 'old-refresh-token')
    authApi.loginUser.mockResolvedValue({
      ok: false,
      json: async () => ({ detail: 'Invalid credentials.' }),
    })
    authApi.refreshToken.mockResolvedValue({ ok: false })

    render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <AuthControls />
        </AuthProvider>
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await waitFor(() => expect(screen.getByText('Invalid credentials.')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Refresh token' }))
    await waitFor(() => expect(screen.getByText('Token refresh failed.')).toBeInTheDocument())
    expect(authApi.refreshToken).toHaveBeenCalledWith({ refresh: 'old-refresh-token' })
  })
})
