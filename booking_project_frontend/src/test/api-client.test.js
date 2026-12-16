import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import apiClient, { setAuthCallbacks } from '../api/client'

describe('API client', () => {
  beforeEach(() => {
    localStorage.clear()
    setAuthCallbacks({ onTokenRefresh: null, onLogout: null })
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    setAuthCallbacks({ onTokenRefresh: null, onLogout: null })
    vi.unstubAllGlobals()
  })

  it('adds JSON and bearer headers while preserving caller headers and options', async () => {
    localStorage.setItem('earthbnb_access', 'access-token')
    fetch.mockResolvedValue({ status: 200 })

    const result = await apiClient('/properties/', {
      method: 'POST',
      headers: { 'X-Request-Id': 'test-1', Authorization: 'Basic ignored' },
      body: '{"title":"home"}',
    })

    expect(result.status).toBe(200)
    const [url, options] = fetch.mock.calls[0]
    expect(url).toMatch(/\/api\/v1\/properties\/$/)
    expect(options).toMatchObject({
      method: 'POST',
      body: '{"title":"home"}',
      headers: {
        'Content-Type': 'application/json',
        'X-Request-Id': 'test-1',
        Authorization: 'Bearer access-token',
      },
    })
  })

  it('omits the authorization header when no access token is stored', async () => {
    fetch.mockResolvedValue({ status: 200 })

    await apiClient('/public/')

    const [, options] = fetch.mock.calls[0]
    expect(options.headers).not.toHaveProperty('Authorization')
    expect(options.headers['Content-Type']).toBe('application/json')
  })

  it('refreshes an expired token and retries the original request once', async () => {
    localStorage.setItem('earthbnb_access', 'expired-token')
    const expiredResponse = { status: 401 }
    const successfulResponse = { status: 200 }
    fetch.mockResolvedValueOnce(expiredResponse).mockResolvedValueOnce(successfulResponse)
    const onTokenRefresh = vi.fn().mockResolvedValue('fresh-token')
    const onLogout = vi.fn()
    setAuthCallbacks({ onTokenRefresh, onLogout })

    const result = await apiClient('/bookings/', { method: 'GET' })

    expect(result).toBe(successfulResponse)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer fresh-token')
    expect(fetch.mock.calls[1][1].method).toBe('GET')
    expect(onTokenRefresh).toHaveBeenCalledOnce()
    expect(onLogout).not.toHaveBeenCalled()
  })

  it('deduplicates concurrent token refreshes and retries each request', async () => {
    localStorage.setItem('earthbnb_access', 'expired-token')
    const attemptCount = new Map()
    fetch.mockImplementation((url) => {
      const attempts = (attemptCount.get(url) ?? 0) + 1
      attemptCount.set(url, attempts)
      return Promise.resolve({ status: attempts === 1 ? 401 : 200 })
    })

    let resolveRefresh
    const refreshResult = new Promise((resolve) => {
      resolveRefresh = resolve
    })
    const onTokenRefresh = vi.fn(() => refreshResult)
    setAuthCallbacks({ onTokenRefresh, onLogout: vi.fn() })

    const requests = [apiClient('/first/'), apiClient('/second/')]
    await vi.waitFor(() => expect(onTokenRefresh).toHaveBeenCalledOnce())
    resolveRefresh('fresh-token')

    const results = await Promise.all(requests)
    expect(results.map(({ status }) => status)).toEqual([200, 200])
    expect(onTokenRefresh).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledTimes(4)
  })

  it('returns the original unauthorized response and logs out when refresh fails', async () => {
    localStorage.setItem('earthbnb_access', 'expired-token')
    const unauthorizedResponse = { status: 401 }
    fetch.mockResolvedValue(unauthorizedResponse)
    const onTokenRefresh = vi.fn().mockRejectedValue(new Error('refresh failed'))
    const onLogout = vi.fn()
    setAuthCallbacks({ onTokenRefresh, onLogout })

    await expect(apiClient('/private/')).resolves.toBe(unauthorizedResponse)
    expect(onLogout).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledOnce()
  })
})
