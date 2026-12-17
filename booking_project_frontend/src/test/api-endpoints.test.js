import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAmenities } from '../api/amenities'
import { fetchMe, loginUser, refreshToken, registerUser } from '../api/auth'
import { createBooking } from '../api/bookings'
import {
  fetchHostDetails,
  fetchHostProperties,
  fetchHostStats,
} from '../api/hosts'
import {
  createProperty,
  fetchProperties,
  fetchPropertyDetails,
  updateProperty,
} from '../api/properties'

const apiClient = vi.hoisted(() => vi.fn())
vi.mock('../api/client', () => ({ default: apiClient }))

function response(data, options = {}) {
  return {
    ok: true,
    json: vi.fn().mockResolvedValue(data),
    ...options,
  }
}

describe('API endpoint modules', () => {
  beforeEach(() => {
    apiClient.mockReset()
  })

  it('sends auth requests with the expected endpoint and payload', async () => {
    const rawResponse = response({ access: 'token' })
    apiClient.mockResolvedValue(rawResponse)

    await registerUser({
      username: 'host',
      email: 'host@example.test',
      password: 'secret',
      role: 'host',
    })
    expect(apiClient).toHaveBeenLastCalledWith('/auth/register/', {
      method: 'POST',
      body: JSON.stringify({
        username: 'host',
        email: 'host@example.test',
        password: 'secret',
        role: 'host',
      }),
    })

    await loginUser({ username: 'host', password: 'secret' })
    expect(apiClient).toHaveBeenLastCalledWith('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username: 'host', password: 'secret' }),
    })

    await refreshToken({ refresh: 'refresh-token' })
    expect(apiClient).toHaveBeenLastCalledWith('/auth/token/refresh/', {
      method: 'POST',
      body: JSON.stringify({ refresh: 'refresh-token' }),
    })

    await fetchMe()
    expect(apiClient).toHaveBeenLastCalledWith('/auth/me/')
    expect(rawResponse.json).not.toHaveBeenCalled()
  })

  it('posts booking data using the API field names', async () => {
    const rawResponse = response({ id: 31 })
    apiClient.mockResolvedValue(rawResponse)

    await expect(
      createBooking({
        propertyId: 7,
        checkInDate: '2099-06-01',
        checkOutDate: '2099-06-04',
        numGuests: 2,
      }),
    ).resolves.toBe(rawResponse)
    expect(apiClient).toHaveBeenCalledWith('/bookings/', {
      method: 'POST',
      body: JSON.stringify({
        property: 7,
        check_in_date: '2099-06-01',
        check_out_date: '2099-06-04',
        num_guests: 2,
      }),
    })
  })

  it('fetches host data and serializes only supplied host-property filters', async () => {
    apiClient.mockResolvedValue(response({ id: 3 }))

    await fetchHostDetails()
    expect(apiClient).toHaveBeenLastCalledWith('/auth/me/')

    await fetchHostProperties({ page: 2, status: 'draft' })
    expect(apiClient).toHaveBeenLastCalledWith(
      '/properties/host_properties/?page=2&status=draft',
    )

    await fetchHostProperties()
    expect(apiClient).toHaveBeenLastCalledWith('/properties/host_properties/')

    await fetchHostStats()
    expect(apiClient).toHaveBeenLastCalledWith('/properties/host_stats/')
  })

  it('serializes property filters and omits falsy filter values', async () => {
    apiClient.mockResolvedValue(response({ count: 0, results: [] }))

    await fetchProperties({
      search: 'Lake view',
      min_price: 0,
      max_price: 500,
      property_type: 'cabin',
      check_in_date: '2099-07-01',
      check_out_date: '2099-07-04',
      guests: 2,
      host: 8,
      page: 3,
    })

    expect(apiClient).toHaveBeenCalledWith(
      '/properties/?search=Lake+view&max_price=500&property_type=cabin&check_in=2099-07-01&check_out=2099-07-04&max_guests=2&host=8&page=3',
    )
  })

  it('fetches property details and creates or updates properties', async () => {
    apiClient.mockResolvedValue(response({ id: 42, title: 'Updated home' }))

    await fetchPropertyDetails(42)
    expect(apiClient).toHaveBeenLastCalledWith('/properties/42/')

    await updateProperty(42, { status: 'paused' })
    expect(apiClient).toHaveBeenLastCalledWith('/properties/42/', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'paused' }),
    })

    const data = { title: 'New home', price_per_night: 180 }
    await createProperty(data)
    expect(apiClient).toHaveBeenLastCalledWith('/properties/', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  })

  it('throws readable errors when host and property requests fail', async () => {
    apiClient.mockResolvedValue(response(null, { ok: false, status: 403 }))
    await expect(fetchHostDetails()).rejects.toThrow(
      '403: Failed to fetch host details',
    )
    await expect(fetchHostProperties({ status: 'draft' })).rejects.toThrow(
      '403: Failed to fetch host properties',
    )
    await expect(fetchHostStats()).rejects.toThrow('403: Failed to fetch host stats')
    await expect(fetchProperties()).rejects.toThrow('Failed to fetch properties')
    await expect(fetchPropertyDetails(6)).rejects.toThrow(
      'Failed to fetch property details for property id: 6',
    )
  })

  it('formats property create and update validation responses into errors', async () => {
    apiClient.mockResolvedValue(
      response({ price_per_night: ['Must be positive.'] }, { ok: false }),
    )

    await expect(updateProperty(42, { price_per_night: -1 })).rejects.toThrow(
      'price_per_night: Must be positive.',
    )
    await expect(createProperty({ price_per_night: -1 })).rejects.toThrow(
      'price_per_night: Must be positive.',
    )
  })

  it('fetches available amenities and throws on error responses', async () => {
    const amenities = [{ id: 1, name: 'Wi-Fi', description: '' }]
    apiClient.mockResolvedValue(response(amenities))

    await expect(fetchAmenities()).resolves.toEqual(amenities)
    expect(apiClient).toHaveBeenCalledWith('/amenities/')

    apiClient.mockResolvedValue(response(null, { ok: false, status: 500 }))
    await expect(fetchAmenities()).rejects.toThrow('Failed to fetch amenities')
  })
})
