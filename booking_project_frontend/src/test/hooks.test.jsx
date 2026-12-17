import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import useAmenities from '../hooks/useAmenities'
import useAuth from '../hooks/useAuth'
import { useCreateBooking } from '../hooks/useCreateBooking'
import useHostDetails from '../hooks/useHostDetails'
import useHostProperties from '../hooks/useHostProperties'
import useHostStats from '../hooks/useHostStats'
import useNotification from '../hooks/useNotification'
import { useProperties } from '../hooks/useProperties'
import usePropertyDetails from '../hooks/usePropertyDetails'
import { usePropertySearchFilters } from '../hooks/usePropertySearchFilters'
import { createTestQueryClient, renderHookWithApp } from './test-utils'

const api = vi.hoisted(() => ({
  createBooking: vi.fn(),
  createProperty: vi.fn(),
  fetchAmenities: vi.fn(),
  fetchHostDetails: vi.fn(),
  fetchHostProperties: vi.fn(),
  fetchHostStats: vi.fn(),
  fetchProperties: vi.fn(),
  fetchPropertyDetails: vi.fn(),
}))

vi.mock('../api/amenities', () => ({ fetchAmenities: api.fetchAmenities }))
vi.mock('../api/bookings', () => ({ createBooking: api.createBooking }))
vi.mock('../api/hosts', () => ({
  fetchHostDetails: api.fetchHostDetails,
  fetchHostProperties: api.fetchHostProperties,
  fetchHostStats: api.fetchHostStats,
}))
vi.mock('../api/properties', () => ({
  createProperty: api.createProperty,
  fetchProperties: api.fetchProperties,
  fetchPropertyDetails: api.fetchPropertyDetails,
}))

describe('application hooks', () => {
  beforeEach(() => {
    Object.values(api).forEach((mock) => mock.mockReset())
  })

  it('exposes authentication and notification context values', () => {
    const showToastNotification = vi.fn()
    const user = { id: 8, username: 'Taylor', role: 'host' }
    const auth = renderHookWithApp(() => useAuth(), { user })
    const notification = renderHookWithApp(() => useNotification(), {
      showToastNotification,
    })

    expect(auth.result.current.user).toEqual(user)
    expect(notification.result.current.showToastNotification).toBe(showToastNotification)
  })

  it('reads and updates persisted property search filters, resetting the page on changes', async () => {
    localStorage.setItem('earthbnb_search_filters', JSON.stringify({ page: 4 }))
    const { result } = renderHookWithApp(() => usePropertySearchFilters())

    expect(result.current.filters.page).toBe(4)

    act(() => result.current.updateFilters({ search: 'coast' }))

    expect(result.current.filters).toMatchObject({ search: 'coast', page: 1 })
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('earthbnb_search_filters'))).toMatchObject({
        search: 'coast',
        page: 1,
      })
    })

    act(() => result.current.setPage(3))
    expect(result.current.filters.page).toBe(3)
  })

  it('loads property results and creates a property', async () => {
    api.fetchProperties.mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [{ id: 3, title: 'Forest Cabin' }],
    })
    api.createProperty.mockResolvedValue({ id: 4 })
    const queryClient = createTestQueryClient()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHookWithApp(() => useProperties(), { queryClient })

    await waitFor(() => expect(result.current.properties).toHaveLength(1))
    expect(result.current.count).toBe(1)
    expect(result.current.hasNext).toBe(false)

    await act(async () => {
      await result.current.submitCreateProperty({ title: 'Lake House' })
    })
    expect(api.createProperty.mock.calls[0][0]).toEqual({ title: 'Lake House' })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['properties'] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['host-properties'] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['host-stats'] })
  })

  it('loads host details and maps host statistic fields', async () => {
    api.fetchHostDetails.mockResolvedValue({ id: 2, username: 'Morgan' })
    api.fetchHostStats.mockResolvedValue({
      total_listings: 6,
      bookings_last_30_days: 9,
      earnings_last_30_days: '1250.50',
    })

    const hostDetails = renderHookWithApp(() => useHostDetails())
    const hostStats = renderHookWithApp(() => useHostStats())

    await waitFor(() => expect(hostDetails.result.current.host?.id).toBe(2))
    await waitFor(() => expect(hostStats.result.current.totalListings).toBe(6))

    expect(hostDetails.result.current.hostDetails.username).toBe('Morgan')
    expect(hostStats.result.current).toMatchObject({
      recentBookings: 9,
      earnings: 1250.5,
    })
  })

  it('loads host properties using the selected page and status filters', async () => {
    api.fetchHostProperties.mockResolvedValue({
      results: [{ id: 4, title: 'Forest Cabin' }],
      next: 'https://example.test/properties/?page=2',
      previous: null,
    })
    const { result } = renderHookWithApp(() => ({
      host: useHostProperties(),
      filters: usePropertySearchFilters(),
    }))

    await waitFor(() => expect(result.current.host.properties).toHaveLength(1))
    expect(api.fetchHostProperties).toHaveBeenCalledWith({ page: 1, status: '' })
    expect(result.current.host).toMatchObject({
      properties: [{ id: 4, title: 'Forest Cabin' }],
      hasNext: true,
      hasPrevious: false,
      isError: false,
    })

    act(() => result.current.filters.updateFilters({ status: 'draft' }))
    await waitFor(() => {
      expect(api.fetchHostProperties).toHaveBeenCalledWith({ page: 1, status: 'draft' })
    })

    act(() => result.current.filters.setPage(2))
    await waitFor(() => {
      expect(api.fetchHostProperties).toHaveBeenCalledWith({ page: 2, status: 'draft' })
    })
  })

  it('loads property details only when an id is supplied', async () => {
    api.fetchPropertyDetails.mockResolvedValue({ id: 12, title: 'City Loft' })

    const disabled = renderHookWithApp(() => usePropertyDetails())
    expect(disabled.result.current.property).toBeUndefined()
    expect(api.fetchPropertyDetails).not.toHaveBeenCalled()

    const enabled = renderHookWithApp(() => usePropertyDetails(12))
    await waitFor(() => expect(enabled.result.current.property?.title).toBe('City Loft'))
    expect(api.fetchPropertyDetails).toHaveBeenCalledWith(12)
  })

  it('creates a booking and notifies the user on success', async () => {
    const booking = { id: 15 }
    const createBookingResponse = { ok: true, json: vi.fn().mockResolvedValue(booking) }
    api.createBooking.mockResolvedValue(createBookingResponse)
    const showToastNotification = vi.fn()
    const { result } = renderHookWithApp(() => useCreateBooking(), {
      showToastNotification,
    })

    let response
    await act(async () => {
      response = await result.current.submitCreateBooking({
        propertyId: 7,
        checkInDate: '2099-01-01',
        checkOutDate: '2099-01-03',
        numGuests: 2,
      })
    })

    expect(response).toEqual(booking)
    expect(api.createBooking).toHaveBeenCalledWith({
      propertyId: 7,
      checkInDate: '2099-01-01',
      checkOutDate: '2099-01-03',
      numGuests: 2,
    })
    expect(showToastNotification).toHaveBeenCalledWith('Booking created successfully!', 'success')
  })

  it('surfaces booking API errors and sends an error notification', async () => {
    api.createBooking.mockResolvedValue({
      ok: false,
      json: vi.fn().mockResolvedValue({ check_in_date: ['Unavailable dates.'] }),
    })
    const showToastNotification = vi.fn()
    const { result } = renderHookWithApp(() => useCreateBooking(), {
      showToastNotification,
    })

    await act(async () => {
      await expect(
        result.current.submitCreateBooking({
          propertyId: 7,
          checkInDate: '2099-01-01',
          checkOutDate: '2099-01-03',
          numGuests: 2,
        }),
      ).rejects.toThrow('check_in_date: Unavailable dates.')
    })

    expect(showToastNotification).toHaveBeenCalledWith(
      'check_in_date: Unavailable dates.',
      'error',
    )
  })

  it('loads available amenities', async () => {
    const amenities = [
      { id: 1, name: 'Parking', description: '' },
      { id: 2, name: 'Wi-Fi', description: '' },
    ]
    api.fetchAmenities.mockResolvedValue(amenities)

    const { result } = renderHookWithApp(() => useAmenities())

    await waitFor(() => expect(result.current.amenities).toEqual(amenities))
    expect(api.fetchAmenities).toHaveBeenCalledOnce()
    expect(result.current.isError).toBe(false)
  })
})
