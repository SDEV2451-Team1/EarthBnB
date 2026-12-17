import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProtectedRoute from '../components/auth/ProtectedRoute'
import AddListingPage from '../pages/AddListingPage'
import HomePage from '../pages/HomePage'
import HostDetailsPage from '../pages/HostDetailsPage'
import LoginPage from '../pages/LoginPage'
import PropertyDetailsPage from '../pages/PropertyDetailsPage'
import { renderWithApp } from './test-utils'

const mocks = vi.hoisted(() => ({
  useAmenities: vi.fn(),
  useHostDetails: vi.fn(),
  useHostProperties: vi.fn(),
  useProperties: vi.fn(),
  usePropertyDetails: vi.fn(),
  useHostStats: vi.fn(),
  updateProperty: vi.fn(),
}))
vi.mock('../hooks/useAmenities', () => ({
  default: mocks.useAmenities,
  useAmenities: mocks.useAmenities,
}))
vi.mock('../hooks/useHostDetails', () => ({ default: mocks.useHostDetails }))
vi.mock('../hooks/useHostProperties', () => ({ default: mocks.useHostProperties }))
vi.mock('../hooks/usePropertyDetails', () => ({ default: mocks.usePropertyDetails }))
vi.mock('../hooks/useHostStats', () => ({ default: mocks.useHostStats }))
vi.mock('../hooks/useProperties', () => ({ useProperties: mocks.useProperties }))
vi.mock('../api/properties', () => ({ updateProperty: mocks.updateProperty }))

function HostDetailsRoute() {
  return (
    <Routes>
      <Route
        path="/hosts/:id"
        element={
          <ProtectedRoute requiredRole="host">
            <HostDetailsPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

function PropertyDetailsRoute() {
  return (
    <Routes>
      <Route path="/properties/:id" element={<PropertyDetailsPage />} />
    </Routes>
  )
}

describe('application pages', () => {
  beforeEach(() => {
    mocks.useAmenities.mockReset()
    mocks.useAmenities.mockReturnValue({
      amenities: [],
      isLoading: false,
      isError: false,
    })
    mocks.useHostDetails.mockReset()
    mocks.useProperties.mockReset()
    mocks.useProperties.mockReturnValue({
      submitCreateProperty: vi.fn(),
      isCreating: false,
    })
    mocks.useHostProperties.mockReset()
    mocks.useHostProperties.mockReturnValue({
      properties: [],
      hasNext: false,
      isLoading: false,
      isError: false,
    })
    mocks.useHostStats.mockReset()
    mocks.useHostStats.mockReturnValue({
      totalListings: 0,
      recentBookings: 0,
      earnings: 0,
      isLoading: false,
      isError: false,
    })
    mocks.usePropertyDetails.mockReset()
    mocks.updateProperty.mockReset()
    mocks.updateProperty.mockResolvedValue({})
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
    expect(screen.getByLabelText('Title')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create Listing' })).toBeInTheDocument()
  })

  it('renders property details with host, amenities, and booking information', () => {
    mocks.usePropertyDetails.mockReturnValue({
      property: {
        id: 17,
        title: 'Mountain Retreat',
        city: 'Banff',
        country: 'Canada',
        property_type: 'cabin',
        bedrooms: 2,
        bathrooms: '1.5',
        max_guests: 4,
        average_rating: '4.75',
        description: 'A quiet mountain stay.',
        host: { username: 'Morgan' },
        amenities: [{ id: 1, name: 'Wi-Fi' }, { id: 2, name: 'Kitchen' }],
        price_per_night: '180',
      },
      isLoading: false,
      isError: false,
    })

    renderWithApp(<PropertyDetailsRoute />, {
      route: '/properties/17',
      user: { id: 5, role: 'guest' },
    })

    expect(screen.getByRole('heading', { name: 'Mountain Retreat' })).toBeInTheDocument()
    expect(screen.getByText('Morgan', { exact: true })).toBeInTheDocument()
    expect(screen.getByText('A quiet mountain stay.')).toBeInTheDocument()
    expect(screen.getByText('Wi-Fi')).toBeInTheDocument()
    expect(screen.getByText('Kitchen')).toBeInTheDocument()
    expect(screen.getByText((_, element) => (
      element.tagName === 'H2' && element.textContent.includes('$180.00 / night')
    ))).toBeInTheDocument()
    expect(mocks.usePropertyDetails).toHaveBeenCalledWith('17')
  })

  it('shows loading and not-found states for property details', () => {
    mocks.usePropertyDetails.mockReturnValue({
      property: undefined,
      isLoading: true,
      isError: false,
    })
    const { rerender } = renderWithApp(<PropertyDetailsRoute />, {
      route: '/properties/17',
    })

    expect(document.querySelector('.loading-spinner')).toBeInTheDocument()

    mocks.usePropertyDetails.mockReturnValue({
      property: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Property lookup failed.'),
    })
    rerender(<PropertyDetailsRoute />)

    expect(screen.getByRole('heading', { name: 'Property Not Found' })).toBeInTheDocument()
    expect(screen.getByText('Property lookup failed.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/')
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

    expect(screen.getByText('Unauthorized')).toBeInTheDocument()
    unmount()

    renderWithApp(<HostDetailsRoute />, {
      route: '/hosts/3',
      user: { id: 4, username: 'Host', role: 'host' },
    })
    expect(screen.getByText('You can only view and manage your own host dashboard.')).toBeInTheDocument()
  })

  it('renders the host dashboard and applies listing status filters', () => {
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
    renderWithApp(<HostDetailsRoute />, {
      route: '/hosts/9',
      user: { id: 9, username: 'Morgan', role: 'host' },
    })

    expect(screen.getByRole('heading', { name: 'Morgan' })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Pinecrest Cedar Cabin/ })).toBeInTheDocument()
    const sidebar = screen.getByRole('complementary')
    fireEvent.click(within(sidebar).getByRole('button', { name: /Draft/ }))
    expect(JSON.parse(localStorage.getItem('earthbnb_search_filters'))).toMatchObject({
      status: 'draft',
      page: 1,
    })
  })

  it('updates a listing status and displays the resulting success message', async () => {
    mocks.useHostDetails.mockReturnValue({
      host: { id: 9, username: 'Morgan', role: 'host' },
      isLoading: false,
      isError: false,
    })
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
    const showToastNotification = vi.fn()
    renderWithApp(<HostDetailsRoute />, {
      route: '/hosts/9',
      user: { id: 9, username: 'Morgan', role: 'host' },
      showToastNotification,
    })

    const row = screen.getByRole('row', { name: /Pinecrest Cedar Cabin/ })
    fireEvent.click(within(row).getAllByRole('button', { name: 'published' })[0])
    fireEvent.click(within(row).getByRole('button', { name: 'draft' }))

    await waitFor(() => {
      expect(mocks.updateProperty).toHaveBeenCalledWith(12, { status: 'draft' })
      expect(showToastNotification).toHaveBeenCalledWith(
        'Property status updated successfully!',
        'success',
      )
    })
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
