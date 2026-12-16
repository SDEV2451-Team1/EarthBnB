import { fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PropertyCard from '../components/property/PropertyCard'
import SearchResults from '../components/property/SearchResults'
import SearchResultsPagination from '../components/property/SearchResultsPagination'
import { renderWithApp } from './test-utils'

const mocks = vi.hoisted(() => ({ useProperties: vi.fn() }))
vi.mock('../hooks/useProperties', () => ({ useProperties: mocks.useProperties }))

const property = {
  id: 17,
  title: 'Mountain Retreat',
  average_rating: '4.75',
  city: 'Banff',
  country: 'Canada',
  price_per_night: 180,
  property_type: 'cabin',
  bedrooms: 2,
  bathrooms: 1,
}

describe('property components', () => {
  beforeEach(() => {
    mocks.useProperties.mockReset()
  })

  it('renders property details with a placeholder when no photo exists', () => {
    renderWithApp(<PropertyCard {...property} />)

    expect(screen.getByText('Mountain Retreat')).toBeInTheDocument()
    expect(screen.getByText('★ 4.8')).toBeInTheDocument()
    expect(screen.getByText('Banff, Canada')).toBeInTheDocument()
    expect(screen.getByText('No photo available')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute(
      'href',
      '/properties/17',
    )
  })

  it('prefers the primary property photo, falling back to the first photo', () => {
    const photos = [
      { image: '/first.jpg', is_primary: false },
      { image: '/primary.jpg', is_primary: true },
    ]
    const { rerender } = renderWithApp(<PropertyCard {...property} photos={photos} />)

    expect(screen.getByRole('img', { name: 'Mountain Retreat' })).toHaveAttribute(
      'src',
      '/primary.jpg',
    )

    rerender(<PropertyCard {...property} photos={[photos[0]]} />)
    expect(screen.getByRole('img', { name: 'Mountain Retreat' })).toHaveAttribute(
      'src',
      '/first.jpg',
    )
  })

  it('shows loading and error states while searching', () => {
    mocks.useProperties.mockReturnValue({
      properties: [],
      count: 0,
      isLoading: true,
      isError: false,
    })
    const { rerender } = renderWithApp(<SearchResults />)

    expect(screen.getByText('Searching for properties…')).toBeInTheDocument()
    expect(document.querySelectorAll('.skeleton')).toHaveLength(24)

    mocks.useProperties.mockReturnValue({
      properties: [],
      count: 0,
      isLoading: false,
      isError: true,
    })
    rerender(<SearchResults />)
    expect(screen.getByText('Failed to load properties. Please try again.')).toBeInTheDocument()
  })

  it('shows empty results and renders property cards for non-empty results', () => {
    mocks.useProperties.mockReturnValue({
      properties: [],
      count: 0,
      hasNext: false,
      isLoading: false,
      isError: false,
    })
    const { rerender } = renderWithApp(<SearchResults />)

    expect(screen.getByText('No properties found')).toBeInTheDocument()
    expect(screen.getByText('0 properties found')).toBeInTheDocument()

    mocks.useProperties.mockReturnValue({
      properties: [property],
      count: 1,
      hasNext: true,
      isLoading: false,
      isError: false,
    })
    rerender(<SearchResults />)

    expect(screen.getByText('1 property found')).toBeInTheDocument()
    expect(screen.getByText('Mountain Retreat')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute(
      'href',
      '/properties/17',
    )
  })

  it('disables previous on the first page and advances when next is selected', () => {
    renderWithApp(<SearchResultsPagination hasNext />)

    const previous = screen.getByRole('button', { name: '« Previous' })
    const next = screen.getByRole('button', { name: 'Next »' })
    expect(previous).toBeDisabled()

    fireEvent.click(next)
    expect(screen.getByRole('button', { name: 'Page 2' })).toBeInTheDocument()
    expect(previous).toBeEnabled()
  })
})
