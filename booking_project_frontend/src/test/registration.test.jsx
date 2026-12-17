import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { registerUser } from '../api/auth'

vi.mock('../api/auth', async (importOriginal) => ({
  ...await importOriginal(),
  registerUser: vi.fn(),
}))

function renderAt(route) {
  window.history.replaceState({}, '', route)
  return render(<App />)
}

function fillRegistrationForm(role = 'guest') {
  fireEvent.change(screen.getByLabelText('Username'), {
    target: { value: 'newuser' },
  })
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'newuser@example.com' },
  })
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'safe-password' },
  })
  fireEvent.change(screen.getByLabelText('Role'), {
    target: { value: role },
  })
}

describe('user registration', () => {
  beforeEach(() => {
    localStorage.clear()
    registerUser.mockReset()
  })

  it('renders the public registration route', () => {
    renderAt('/register')

    expect(screen.getByRole('heading', {
      name: 'Register for EarthBnB',
    })).toBeInTheDocument()
    expect(screen.getByLabelText('Username')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByLabelText('Role')).toBeInTheDocument()
  })

  it('navigates between login and registration', () => {
    renderAt('/login')

    fireEvent.click(within(screen.getByRole('main')).getByRole('link', {
      name: 'Register',
    }))

    expect(window.location.pathname).toBe('/register')
    expect(screen.getByRole('heading', {
      name: 'Register for EarthBnB',
    })).toBeInTheDocument()

    fireEvent.click(within(screen.getByRole('main')).getByRole('link', {
      name: 'Sign In',
    }))

    expect(window.location.pathname).toBe('/login')
    expect(screen.getByRole('heading', {
      name: 'Sign In to EarthBnB',
    })).toBeInTheDocument()
  })

  it.each(['guest', 'host'])('registers a %s and redirects to login', async (role) => {
    registerUser.mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 10,
        username: 'newuser',
        email: 'newuser@example.com',
        role,
      }),
    })

    renderAt('/register')
    fillRegistrationForm(role)

    fireEvent.click(screen.getByRole('button', { name: 'Register' }))

    await waitFor(() => {
      expect(registerUser).toHaveBeenCalledWith({
        username: 'newuser',
        email: 'newuser@example.com',
        password: 'safe-password',
        role,
      })
      expect(window.location.pathname).toBe('/login')
    })

    expect(screen.getByRole('heading', {
      name: 'Sign In to EarthBnB',
    })).toBeInTheDocument()
    expect(localStorage.getItem('earthbnb_access')).toBeNull()
  })

  it('displays backend validation errors and stays on the registration page', async () => {
    registerUser.mockResolvedValue({
      ok: false,
      json: async () => ({
        username: ['A user with that username already exists.'],
        email: ['This email is already registered.'],
      }),
    })

    renderAt('/register')
    fillRegistrationForm()

    fireEvent.click(screen.getByRole('button', { name: 'Register' }))

    const alert = await screen.findByRole('alert')

    expect(alert).toHaveTextContent('username: A user with that username already exists.')
    expect(alert).toHaveTextContent('email: This email is already registered.')
    expect(window.location.pathname).toBe('/register')
    expect(screen.getByRole('button', { name: 'Register' })).toBeEnabled()
  })

  it('prevents duplicate registration requests while loading', async () => {
    let resolveRegistration

    registerUser.mockReturnValue(new Promise((resolve) => {
      resolveRegistration = resolve
    }))

    renderAt('/register')
    fillRegistrationForm()

    const button = screen.getByRole('button', { name: 'Register' })

    fireEvent.click(button)

    await waitFor(() => {
      expect(button).toBeDisabled()
      expect(registerUser).toHaveBeenCalledTimes(1)
    })

    fireEvent.click(button)
    fireEvent.submit(button.closest('form'))

    expect(registerUser).toHaveBeenCalledTimes(1)

    resolveRegistration({
      ok: true,
      json: async () => ({ id: 10, role: 'guest' }),
    })

    expect(await screen.findByRole('heading', {
      name: 'Sign In to EarthBnB',
    })).toBeInTheDocument()
  })
})
