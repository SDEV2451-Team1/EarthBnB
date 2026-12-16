import { fireEvent, screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AddListingPage from '../pages/AddListingPage'
import HomePage from '../pages/HomePage'
import HostDetailsPage from '../pages/HostDetailsPage'
import LoginPage from '../pages/LoginPage'
import { renderWithApp } from './test-utils'

const mocks = vi.hoisted(() => ({
  useHostDetails: vi.fn(),
  useProperties: vi.fn(),
}))
vi.mock('../hooks/useHostDetails', () => ({ default: mocks.useHostDetails }))
vi.mock('../hooks/useProperties', () => ({ useProperties: mocks.useProperties }))

function HostDetailsRoute() {
  return (
    <Routes>
      <Route path="/hosts/:id" element={<HostDetailsPage />} />
    </Routes>
  )
}

describe('application pages', () => {
  beforeEach(() => {
    mocks.useHostDetails.mockReset()
    mocks.useProperties.mockReset()
  })

  it('renders the home search page and its current search state', () => {
    mocks.useProperties.mockReturnValue({
      properties: [],
      count: 0,
      hasNext: false,
      isLoading: true,
      isError: false,
    })
    renderWithApp(<HomePage />)

    expect(screen.getByLabelText('Location')).toBeInTheDocument()
    expect(screen.getByLabelText('Property Type')).toBeInTheDocument()
    expect(screen.getByText('Searching for properties…')).toBeInTheDocument()
  })

  it('submits login credentials and renders authentication errors', () => {
    const login = vi.fn((_credentials, options) => {
      options.onSuccess()
      return Promise.resolve()
    })
    const authValue = {
      user: null,
      logout: vi.fn(),
      login,
      isLoggingIn: false,
      loginError: null,
    }
    const { unmount } = renderWithApp(<LoginPage />, { authValue })

    fireEvent.change(screen.getByPlaceholderText('Enter your username'), {
      target: { value: 'renter' },
    })
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'passphrase' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))

    expect(login).toHaveBeenCalledWith(
      { username: 'renter', password: 'passphrase' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    unmount()

    renderWithApp(<LoginPage />, {
      authValue: {
        ...authValue,
        loginError: new Error('Invalid credentials'),
      },
    })
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
  })

  it('renders the add-listing page inside the authenticated host layout', () => {
    renderWithApp(<AddListingPage />, {
      user: { id: 5, username: 'HostName', role: 'host' },
    })

    expect(screen.getByRole('link', { name: 'EarthBnB' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'My Host Profile' })).toHaveAttribute(
      'href',
      '/hosts/5',
    )
  })

  it('protects the host dashboard from guests and wrong host accounts', () => {
    mocks.useHostDetails.mockReturnValue({
      host: null,
      isLoading: false,
      isError: false,
    })
    const { unmount } = renderWithApp(<HostDetailsRoute />, {
      route: '/hosts/3',
      user: { id: 3, username: 'Guest', role: 'guest' },
    })

    expect(screen.getByText('Permission Denied')).toBeInTheDocument()
    unmount()

    renderWithApp(<HostDetailsRoute />, {
      route: '/hosts/3',
      user: { id: 4, username: 'Host', role: 'host' },
    })
    expect(screen.getByText('You can only view and manage your own host dashboard.')).toBeInTheDocument()
  })

  it('renders the host dashboard and filters listings by status', () => {
    mocks.useHostDetails.mockReturnValue({
      host: {
        id: 9,
        username: 'Morgan',
        role: 'host',
        email: 'morgan@example.test',
      },
      isLoading: false,
      isError: false,
    })
    renderWithApp(<HostDetailsRoute />, {
      route: '/hosts/9',
      user: { id: 9, username: 'Morgan', role: 'host' },
    })

    expect(screen.getByRole('heading', { name: 'Morgan' })).toBeInTheDocument()
    expect(screen.getByText('Your Listings (12)')).toBeInTheDocument()
    const sidebar = screen.getByRole('complementary')
    fireEvent.click(within(sidebar).getByRole('button', { name: /Draft/ }))
    expect(screen.getByText('Your Listings (2)')).toBeInTheDocument()
    expect(screen.getByText('Filter: Draft')).toBeInTheDocument()
  })

  it('updates a listing status and displays the resulting success message', () => {
    mocks.useHostDetails.mockReturnValue({
      host: { id: 9, username: 'Morgan', role: 'host' },
      isLoading: false,
      isError: false,
    })
    const showToastNotification = vi.fn()
    renderWithApp(<HostDetailsRoute />, {
      route: '/hosts/9',
      user: { id: 9, username: 'Morgan', role: 'host' },
      showToastNotification,
    })

    const row = screen.getByRole('row', { name: /Pinecrest Cedar Cabin/ })
    fireEvent.click(within(row).getByRole('button', { name: /Published/ }))
    fireEvent.click(within(row).getByRole('button', { name: 'Draft' }))

    expect(within(row).getByRole('button', { name: /Draft/ })).toBeInTheDocument()
    expect(showToastNotification).toHaveBeenCalledWith(
      'Listing status updated to Draft.',
      'success',
    )
  })

  it('shows loading and error states while loading host details', () => {
    mocks.useHostDetails.mockReturnValue({ host: null, isLoading: true, isError: false })
    const { rerender } = renderWithApp(<HostDetailsRoute />, {
      route: '/hosts/9',
      user: { id: 9, username: 'Morgan', role: 'host' },
    })

    expect(screen.getByText('Loading host profile...')).toBeInTheDocument()

    mocks.useHostDetails.mockReturnValue({
      host: null,
      isLoading: false,
      isError: true,
      error: new Error('Host lookup failed'),
    })
    rerender(<HostDetailsRoute />)
    expect(screen.getByText('Host lookup failed')).toBeInTheDocument()
  })
})
