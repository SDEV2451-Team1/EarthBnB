import { describe, expect, it } from 'vitest'
import { formatApiErrors } from '../utils/formatErrors'
import {
  clearStoredTokens,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setAccessToken,
  setRefreshToken,
  setStoredUser,
} from '../api/tokenStorage'

describe('API error formatting', () => {
  it('formats strings, arrays, and field validation objects', () => {
    expect(formatApiErrors('Invalid request')).toBe('Invalid request')
    expect(formatApiErrors(['First issue', 'Second issue'])).toBe(
      'First issue Second issue',
    )
    expect(
      formatApiErrors({
        title: ['Required.', 'Must be unique.'],
        price_per_night: 'Must be positive.',
      }),
    ).toBe('title: Required. Must be unique. price_per_night: Must be positive.')
  })

  it('returns a useful fallback for nullish and primitive error values', () => {
    expect(formatApiErrors(null)).toBe('An unknown error occurred.')
    expect(formatApiErrors(403)).toBe('403')
  })
})

describe('token storage', () => {
  it('stores, reads, and clears authentication tokens and user details', () => {
    setAccessToken('access-token')
    setRefreshToken('refresh-token')
    setStoredUser({ id: 14, username: 'Jordan', role: 'host' })

    expect(getAccessToken()).toBe('access-token')
    expect(getRefreshToken()).toBe('refresh-token')
    expect(getStoredUser()).toEqual({ id: 14, username: 'Jordan', role: 'host' })

    clearStoredTokens()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    expect(getStoredUser()).toBeNull()
  })

  it('does not restore users with incomplete stored identity', () => {
    localStorage.setItem('earthbnb_user_id', '14')
    expect(getStoredUser()).toBeNull()
  })
})
