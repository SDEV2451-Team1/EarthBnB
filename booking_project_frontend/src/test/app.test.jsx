import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const mocks = vi.hoisted(() => ({
  useHostDetails: vi.fn(),
  useProperties: vi.fn(),
}))
vi.mock('../hooks/useHostDetails', () => ({ default: mocks.useHostDetails }))
vi.mock('../hooks/useProperties', () => ({ useProperties: mocks.useProperties }))

function renderAt(route) {
  window.history.replaceState({}, '', route)
  return render(<App />)
}

function storeUser({ id, username, role }) {
  localStorage.setItem('earthbnb_user_id', String(id))
  localStorage.setItem('earthbnb_username', username)
  localStorage.setItem('earthbnb_role', role)
}

describe('application routing', () => {
  beforeEach(() => {
    mocks.useProperties.mockReset()
    mocks.useHostDetails.mockReset()
    mocks.useProperties.mockReturnValue({
      properties: [],
      count: 0,
      hasNext: false,
      isLoading: false,
      isError: false,
    })
  })

  it('renders the home route and navigates to the login route', () => {
    renderAt('/')

    expect(screen.getByLabelText('Location')).toBeInTheDocument()
    act(() => {
      window.history.pushState({}, '', '/login')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(screen.getByRole('heading', { name: 'Sign In to EarthBnB' })).toBeInTheDocument()
  })

  it('renders the authenticated host dashboard and its add-listing route', () => {
    storeUser({ id: 9, username: 'Morgan', role: 'host' })
    mocks.useHostDetails.mockReturnValue({
      host: { id: 9, username: 'Morgan', role: 'host' },
      isLoading: false,
      isError: false,
    })
    renderAt('/hosts/9')

    expect(screen.getByRole('heading', { name: 'Morgan' })).toBeInTheDocument()
    expect(screen.getByText('Your Listings (12)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: '+ Add New Listing' }))

    expect(screen.getByRole('link', { name: 'My Host Profile' })).toHaveAttribute(
      'href',
      '/hosts/9',
    )
    expect(screen.queryByLabelText('Location')).not.toBeInTheDocument()
  })

  it('guards host and add-listing routes for signed-out and guest users', () => {
    const { unmount } = renderAt('/hosts/9')
    expect(screen.getByRole('heading', { name: 'Sign In to EarthBnB' })).toBeInTheDocument()
    unmount()

    storeUser({ id: 4, username: 'Renter', role: 'guest' })
    renderAt('/listings/add')
    expect(screen.getByText('Unauthorized')).toBeInTheDocument()
  })
})
