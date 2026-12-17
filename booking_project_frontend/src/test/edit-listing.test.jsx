import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProtectedRoute from '../components/auth/ProtectedRoute'
import EditListingForm from '../components/forms/EditListingForm'
import HostPropertyTable from '../components/host/HostPropertyTable'
import useUpdateProperty from '../hooks/useUpdateProperty'
import EditListingPage from '../pages/EditListingPage'
import PropertyDetailsPage from '../pages/PropertyDetailsPage'
import {
  createTestQueryClient,
  renderHookWithApp,
  renderWithApp,
} from './test-utils'

const api = vi.hoisted(() => ({
  fetchAmenities: vi.fn(),
  fetchPropertyDetails: vi.fn(),
  updateProperty: vi.fn(),
}))

vi.mock('../api/amenities', () => ({
  fetchAmenities: api.fetchAmenities,
}))

vi.mock('../api/properties', () => ({
  fetchPropertyDetails: api.fetchPropertyDetails,
  updateProperty: api.updateProperty,
}))

const sampleAmenities = [
  { id: 1, name: 'Wi-Fi', description: '' },
  { id: 2, name: 'Pool', description: '' },
  { id: 3, name: 'Parking', description: '' },
]

const sampleProperty = {
  id: 14,
  host: { id: 5, username: 'Morgan', email: 'morgan@example.test' },
  title: 'Cedar Ridge Cabin',
  description: 'Cozy cabin with mountain views.',
  property_type: 'cottage',
  address: '42 Pine Trail',
  city: 'Banff',
  state_province: 'Alberta',
  postal_code: 'T1L 1A1',
  country: 'Canada',
  bedrooms: 0,
  bathrooms: '1.5',
  max_guests: 4,
  price_per_night: '149.99',
  status: 'published',
  average_rating: '4.80',
  amenities: [
    { id: 1, name: 'Wi-Fi', description: '' },
    { id: 3, name: 'Parking', description: '' },
  ],
}

function CurrentPath() {
  const location = useLocation()
  return <output>{location.pathname}</output>
}

function EditListingRoute() {
  return (
    <Routes>
      <Route path="/login" element={<p>Login screen</p>} />
      <Route path="/hosts/:id" element={<p>Host dashboard</p>} />
      <Route
        path="/listings/:id/edit"
        element={
          <ProtectedRoute requiredRole="host">
            <EditListingPage />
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

describe('edit property feature', () => {
  beforeEach(() => {
    Object.values(api).forEach((mock) => mock.mockReset())
    api.fetchAmenities.mockResolvedValue(sampleAmenities)
    api.fetchPropertyDetails.mockResolvedValue(sampleProperty)
    api.updateProperty.mockResolvedValue({ ...sampleProperty, title: 'Updated Cabin' })
  })

  describe('useUpdateProperty hook', () => {
    it('updates a property and invalidates property and host caches', async () => {
      const queryClient = createTestQueryClient()
      const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
      const { result } = renderHookWithApp(() => useUpdateProperty(), { queryClient })

      await act(async () => {
        await result.current.submitUpdateProperty({
          id: 14,
          data: { title: 'Updated Cabin' },
        })
      })

      expect(api.updateProperty).toHaveBeenCalledWith(14, { title: 'Updated Cabin' })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['properties'] })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['host-properties'] })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['host-stats'] })
    })

    it('surfaces API errors when updateProperty rejects', async () => {
      api.updateProperty.mockRejectedValue(new Error('Permission denied'))
      const { result } = renderHookWithApp(() => useUpdateProperty())

      await act(async () => {
        await expect(
          result.current.submitUpdateProperty({ id: 14, data: { title: 'Nope' } }),
        ).rejects.toThrow('Permission denied')
      })

      await waitFor(() => {
        expect(result.current.updateError?.message).toBe('Permission denied')
      })
    })
  })

  describe('EditListingForm', () => {
    it('pre-populates all fields and existing amenities and submits updated values', async () => {
      const showToastNotification = vi.fn()
      renderWithApp(
        <>
          <EditListingForm property={sampleProperty} />
          <CurrentPath />
        </>,
        { user: { id: 5, role: 'host' }, showToastNotification },
      )

      expect(screen.getByLabelText('Title')).toHaveValue('Cedar Ridge Cabin')
      expect(screen.getByLabelText('Description')).toHaveValue('Cozy cabin with mountain views.')
      expect(screen.getByLabelText('Property Type')).toHaveValue('cottage')
      expect(screen.getByLabelText('Address')).toHaveValue('42 Pine Trail')
      expect(screen.getByLabelText('City')).toHaveValue('Banff')
      expect(screen.getByLabelText('State / Province')).toHaveValue('Alberta')
      expect(screen.getByLabelText('Postal Code')).toHaveValue('T1L 1A1')
      expect(screen.getByLabelText('Country')).toHaveValue('Canada')
      expect(screen.getByLabelText('Bedrooms')).toHaveValue(0)
      expect(screen.getByLabelText('Bathrooms')).toHaveValue(1.5)
      expect(screen.getByLabelText('Max Guests')).toHaveValue(4)
      expect(screen.getByLabelText('Price per Night')).toHaveValue(149.99)
      expect(screen.getByLabelText('Status')).toHaveValue('published')
      expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/hosts/5')

      await waitFor(() => {
        expect(screen.getByLabelText('Wi-Fi')).toBeChecked()
      })
      expect(screen.getByLabelText('Pool')).not.toBeChecked()
      expect(screen.getByLabelText('Parking')).toBeChecked()

      fireEvent.change(screen.getByLabelText('Title'), {
        target: { value: '  Updated Ridge Cabin  ' },
      })
      fireEvent.change(screen.getByLabelText('Price per Night'), {
        target: { value: '199.50' },
      })
      fireEvent.click(screen.getByLabelText('Parking'))
      fireEvent.click(screen.getByLabelText('Pool'))
      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

      await waitFor(() => {
        expect(api.updateProperty).toHaveBeenCalledWith(14, {
          title: 'Updated Ridge Cabin',
          description: 'Cozy cabin with mountain views.',
          property_type: 'cottage',
          address: '42 Pine Trail',
          city: 'Banff',
          state_province: 'Alberta',
          postal_code: 'T1L 1A1',
          country: 'Canada',
          bedrooms: 0,
          bathrooms: 1.5,
          max_guests: 4,
          price_per_night: 199.5,
          status: 'published',
          amenities: [1, 2],
        })
      })

      expect(showToastNotification).toHaveBeenCalledWith(
        'Property updated successfully!',
        'success',
      )
      expect(screen.getByRole('status')).toHaveTextContent('/hosts/5')
    })

    it('omits amenities from the update payload when loading amenities fails', async () => {
      api.fetchAmenities.mockRejectedValue(new Error('Amenities unavailable'))
      renderWithApp(<EditListingForm property={sampleProperty} />, {
        user: { id: 5, role: 'host' },
      })

      await waitFor(() => {
        expect(
          screen.getByText(
            'Could not load amenities. Your existing amenities will be kept if you save now.',
          ),
        ).toBeInTheDocument()
      })

      fireEvent.change(screen.getByLabelText('Title'), {
        target: { value: 'Updated Title Only' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

      await waitFor(() => {
        expect(api.updateProperty).toHaveBeenCalledOnce()
      })

      const [id, submittedPayload] = api.updateProperty.mock.calls[0]
      expect(id).toBe(14)
      expect(submittedPayload.title).toBe('Updated Title Only')
      expect(submittedPayload).not.toHaveProperty('amenities')
    })

    it('validates invalid inputs before submitting', async () => {
      const showToastNotification = vi.fn()
      renderWithApp(<EditListingForm property={sampleProperty} />, {
        user: { id: 5, role: 'host' },
        showToastNotification,
      })

      fireEvent.change(screen.getByLabelText('Title'), { target: { value: '   ' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
      expect(screen.getByText('Please fill in all required fields.')).toBeInTheDocument()
      expect(api.updateProperty).not.toHaveBeenCalled()

      fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Valid Title' } })
      fireEvent.change(screen.getByLabelText('Bedrooms'), { target: { value: '-1' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
      expect(
        screen.getByText('Bedrooms must be a whole number of 0 or more.'),
      ).toBeInTheDocument()

      fireEvent.change(screen.getByLabelText('Bedrooms'), { target: { value: '2' } })
      fireEvent.change(screen.getByLabelText('Bathrooms'), { target: { value: '0' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
      expect(screen.getByText('Bathrooms must be greater than 0.')).toBeInTheDocument()

      fireEvent.change(screen.getByLabelText('Bathrooms'), { target: { value: '1.5' } })
      fireEvent.change(screen.getByLabelText('Max Guests'), { target: { value: '0' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
      expect(
        screen.getByText('Max guests must be a whole number of at least 1.'),
      ).toBeInTheDocument()

      fireEvent.change(screen.getByLabelText('Max Guests'), { target: { value: '4' } })
      fireEvent.change(screen.getByLabelText('Price per Night'), { target: { value: '0' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
      expect(screen.getByText('Price per night must be greater than 0.')).toBeInTheDocument()
      expect(api.updateProperty).not.toHaveBeenCalled()
    })

    it('shows inline and toast errors when the update request fails', async () => {
      api.updateProperty.mockRejectedValue(new Error('price_per_night: Must be positive.'))
      const showToastNotification = vi.fn()
      renderWithApp(<EditListingForm property={sampleProperty} />, {
        user: { id: 5, role: 'host' },
        showToastNotification,
      })

      await waitFor(() => {
        expect(screen.getByLabelText('Wi-Fi')).toBeChecked()
      })

      fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

      await waitFor(() => {
        expect(screen.getByText('price_per_night: Must be positive.')).toBeInTheDocument()
      })
      expect(showToastNotification).toHaveBeenCalledWith(
        'price_per_night: Must be positive.',
        'error',
      )
    })
  })

  describe('EditListingPage and route guards', () => {
    it('redirects signed-out users and blocks guests from /listings/:id/edit', () => {
      const { unmount } = renderWithApp(<EditListingRoute />, {
        route: '/listings/14/edit',
      })
      expect(screen.getByText('Login screen')).toBeInTheDocument()
      unmount()

      renderWithApp(<EditListingRoute />, {
        route: '/listings/14/edit',
        user: { id: 5, username: 'Guest', role: 'guest' },
      })
      expect(screen.getByText('Unauthorized')).toBeInTheDocument()
    })

    it('shows loading and not-found states when fetching property details', async () => {
      api.fetchPropertyDetails.mockReturnValue(new Promise(() => {}))
      const { unmount } = renderWithApp(<EditListingRoute />, {
        route: '/listings/14/edit',
        user: { id: 5, username: 'Morgan', role: 'host' },
      })
      expect(screen.getByLabelText('Loading property details')).toBeInTheDocument()
      unmount()

      api.fetchPropertyDetails.mockRejectedValue(new Error('Property not found'))
      renderWithApp(<EditListingRoute />, {
        route: '/listings/999/edit',
        user: { id: 5, username: 'Morgan', role: 'host' },
      })

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Property Not Found' })).toBeInTheDocument()
      })
      expect(screen.getByText('Property not found')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Back to Dashboard' })).toHaveAttribute(
        'href',
        '/hosts/5',
      )
    })

    it('shows Unauthorized when a host tries to edit another host listing', async () => {
      renderWithApp(<EditListingRoute />, {
        route: '/listings/14/edit',
        user: { id: 99, username: 'OtherHost', role: 'host' },
      })

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Unauthorized' })).toBeInTheDocument()
      })
      expect(
        screen.getByText('You can only edit your own property listings.'),
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Back to Dashboard' })).toHaveAttribute(
        'href',
        '/hosts/99',
      )
    })

    it('renders EditListingForm pre-populated for the owning host', async () => {
      renderWithApp(<EditListingRoute />, {
        route: '/listings/14/edit',
        user: { id: 5, username: 'Morgan', role: 'host' },
      })

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Edit Listing' })).toBeInTheDocument()
      })
      expect(screen.getByLabelText('Title')).toHaveValue('Cedar Ridge Cabin')
      expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument()
    })
  })

  describe('Edit Listing navigation links', () => {
    it('renders an Edit link for each row in HostPropertyTable and an 8-column empty row', () => {
      const { rerender } = renderWithApp(
        <HostPropertyTable properties={[sampleProperty]} isLoading={false} isError={false} />,
      )

      const row = screen.getByRole('row', { name: /Cedar Ridge Cabin/ })
      expect(within(row).getByRole('link', { name: 'Edit' })).toHaveAttribute(
        'href',
        '/listings/14/edit',
      )

      rerender(<HostPropertyTable properties={[]} isLoading={false} isError={false} />)
      const emptyCell = screen.getByText('No properties found.').closest('td')
      expect(emptyCell).toHaveAttribute('colspan', '8')
    })

    it('shows Edit Listing on PropertyDetailsPage only to the property owner', async () => {
      const { unmount } = renderWithApp(<PropertyDetailsRoute />, {
        route: '/properties/14',
        user: { id: 5, username: 'Morgan', role: 'host' },
      })

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Cedar Ridge Cabin' })).toBeInTheDocument()
      })
      expect(screen.getByRole('link', { name: 'Edit Listing' })).toHaveAttribute(
        'href',
        '/listings/14/edit',
      )
      unmount()

      renderWithApp(<PropertyDetailsRoute />, {
        route: '/properties/14',
        user: { id: 99, username: 'OtherUser', role: 'host' },
      })

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Cedar Ridge Cabin' })).toBeInTheDocument()
      })
      expect(screen.queryByRole('link', { name: 'Edit Listing' })).not.toBeInTheDocument()
    })
  })
})
