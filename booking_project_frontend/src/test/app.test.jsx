import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'

const mocks = vi.hoisted(() => ({
  useHostDetails: vi.fn(),
  useHostProperties: vi.fn(),
  useHostStats: vi.fn(),
  useProperties: vi.fn(),
  usePropertyDetails: vi.fn(),
}))
vi.mock('../hooks/useHostDetails', () => ({ default: mocks.useHostDetails }))
vi.mock('../hooks/useHostProperties', () => ({ default: mocks.useHostProperties }))
vi.mock('../hooks/useHostStats', () => ({ default: mocks.useHostStats }))
vi.mock('../hooks/usePropertyDetails', () => ({ default: mocks.usePropertyDetails }))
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
      submitCreateProperty: vi.fn(),
      isCreating: false,
    })
    mocks.useHostProperties.mockReset()
    mocks.useHostProperties.mockReturnValue({
      properties: [{
        id: 12,
        title: 'Pinecrest Cedar Cabin',
        property_type: 'cabin',
        city: 'Banff',
        country: 'Canada',
        price_per_night: '180',
        max_guests: 4,
        bedrooms: 2,
        bathrooms: '1.5',
        status: 'published',
      }],
      hasNext: false,
      isLoading: false,
      isError: false,
    })
    mocks.useHostStats.mockReset()
    mocks.useHostStats.mockReturnValue({
      totalListings: 1,
      recentBookings: 0,
      earnings: 0,
      isLoading: false,
      isError: false,
    })
    mocks.usePropertyDetails.mockReset()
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
    expect(screen.getByRole('row', { name: /Pinecrest Cedar Cabin/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: '+ Add New Listing' }))

    expect(screen.getByRole('link', { name: 'My Host Profile' })).toHaveAttribute(
      'href',
      '/hosts/9',
    )
    expect(screen.getByLabelText('Title')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create Listing' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Location')).not.toBeInTheDocument()
  })

  it('protects property details and loads the authenticated property route', () => {
    const { unmount } = renderAt('/properties/17')
    expect(screen.getByRole('heading', { name: 'Sign In to EarthBnB' })).toBeInTheDocument()
    unmount()

    storeUser({ id: 4, username: 'Renter', role: 'guest' })
    mocks.usePropertyDetails.mockReturnValue({
      property: {
        id: 17,
        title: 'Mountain Retreat',
        city: 'Banff',
        country: 'Canada',
        bedrooms: 2,
        bathrooms: 1,
        max_guests: 4,
        description: 'A quiet mountain stay.',
        price_per_night: 180,
      },
      isLoading: false,
      isError: false,
    })
    renderAt('/properties/17')

    expect(screen.getByRole('heading', { name: 'Mountain Retreat' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Book Now' })).toBeInTheDocument()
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
