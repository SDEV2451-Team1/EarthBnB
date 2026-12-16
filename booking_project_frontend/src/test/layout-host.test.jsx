import { fireEvent, screen, waitFor } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProtectedRoute from '../components/auth/ProtectedRoute'
import HostStatsCard from '../components/host/HostStatsCard'
import HostStatsSection from '../components/host/HostStatsSection'
import PropertyStatusDropdown from '../components/host/PropertyStatusDropdown'
import DrawerLayout from '../components/layout/DrawerLayout'
import MainLayout from '../components/layout/MainLayout'
import Navbar from '../components/layout/Navbar'
import { renderWithApp } from './test-utils'

const mocks = vi.hoisted(() => ({ updateProperty: vi.fn(), useHostStats: vi.fn() }))
vi.mock('../api/properties', () => ({ updateProperty: mocks.updateProperty }))
vi.mock('../hooks/useHostStats', () => ({ default: mocks.useHostStats }))

describe('layout and host components', () => {
  beforeEach(() => {
    mocks.updateProperty.mockReset()
    mocks.useHostStats.mockReset()
  })

  it('shows navigation for signed-out users and host account actions when signed in', () => {
    const { unmount } = renderWithApp(<Navbar />)
    expect(screen.getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/login')
    unmount()

    const logout = vi.fn()
    renderWithApp(
      <Navbar />,
      { user: { id: 4, username: 'Avery', role: 'host' }, logout },
    )
    expect(screen.getByText('Avery')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'My Host Profile' })).toHaveAttribute(
      'href',
      '/hosts/4',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }))
    expect(logout).toHaveBeenCalledOnce()
  })

  it('renders the main layout and toggles the drawer sidebar', () => {
    renderWithApp(
      <MainLayout sidebar={<p>Filter options</p>} title="Search Filters">
        <p>Page content</p>
      </MainLayout>,
    )

    expect(screen.getByRole('link', { name: 'EarthBnB' })).toHaveAttribute('href', '/')
    expect(screen.getByText('Page content')).toBeInTheDocument()
    expect(screen.getByText('Filter options')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
  })

  it('redirects unauthenticated users and blocks users with the wrong role', () => {
    const protectedRoutes = (
      <>
        <Routes>
          <Route path="/login" element={<p>Login screen</p>} />
          <Route
            path="/private"
            element={
        <ProtectedRoute requiredRole="host">
          <p>Host content</p>
        </ProtectedRoute>
            }
          />
        </Routes>
      </>
    )
    const { unmount } = renderWithApp(protectedRoutes, {
      route: '/private',
    })
    expect(screen.getByText('Login screen')).toBeInTheDocument()
    unmount()

    const wrongRole = renderWithApp(protectedRoutes, {
      route: '/private',
      user: { id: 1, role: 'guest' },
    })
    expect(screen.getByText('Unauthorized')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/')
    wrongRole.unmount()

    renderWithApp(protectedRoutes, {
      route: '/private',
      user: { id: 1, role: 'host' },
    })
    expect(screen.getByText('Host content')).toBeInTheDocument()
  })

  it('renders host statistics in loading, error, and success states', () => {
    mocks.useHostStats.mockReturnValue({
      isLoading: true,
      isError: false,
    })
    const { rerender } = renderWithApp(<HostStatsSection />)
    expect(screen.getByText('Loading host statistics...')).toBeInTheDocument()

    mocks.useHostStats.mockReturnValue({ isLoading: false, isError: true })
    rerender(<HostStatsSection />)
    expect(screen.getByText('Failed to load host statistics. Please try again.')).toBeInTheDocument()

    mocks.useHostStats.mockReturnValue({
      totalListings: 3,
      recentBookings: 5,
      earnings: 743.2,
      isLoading: false,
      isError: false,
    })
    rerender(<HostStatsSection />)
    expect(screen.getByText('Total Listings')).toBeInTheDocument()
    expect(screen.getByText('$743.20')).toBeInTheDocument()
  })

  it('displays a host stat value or placeholder and optional description', () => {
    const { rerender } = renderWithApp(
      <HostStatsCard title="Total Listings" value={2} description="Published homes" />,
    )
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('Published homes')).toBeInTheDocument()

    rerender(<HostStatsCard title="Bookings" value={null} />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('updates property status and reports success', async () => {
    mocks.updateProperty.mockResolvedValue({ id: 10, status: 'paused' })
    const showToastNotification = vi.fn()
    renderWithApp(
      <PropertyStatusDropdown property={{ id: 10, status: 'published' }} />,
      { showToastNotification },
    )

    expect(screen.getAllByRole('button', { name: 'published' })).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'paused' }))

    await waitFor(() => {
      expect(mocks.updateProperty).toHaveBeenCalledWith(10, { status: 'paused' })
      expect(showToastNotification).toHaveBeenCalledWith(
        'Property status updated successfully!',
        'success',
      )
    })
  })

  it('reports property status update failures', async () => {
    mocks.updateProperty.mockRejectedValue(new Error('Permission denied'))
    const showToastNotification = vi.fn()
    renderWithApp(
      <PropertyStatusDropdown property={{ id: 10, status: 'published' }} />,
      { showToastNotification },
    )

    fireEvent.click(screen.getByRole('button', { name: 'paused' }))

    await waitFor(() => {
      expect(showToastNotification).toHaveBeenCalledWith('Permission denied', 'error')
    })
  })

  it('exposes a status dropdown control for each property status', () => {
    renderWithApp(<PropertyStatusDropdown property={{ id: 10, status: 'draft' }} />)

    expect(screen.getByRole('button', { name: 'published' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'draft' }).at(-1)).toBeDisabled()
    expect(screen.getByRole('button', { name: 'paused' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'archived' })).toBeEnabled()
  })
})
