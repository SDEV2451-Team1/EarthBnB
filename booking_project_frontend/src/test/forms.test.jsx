import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import BookingForm from '../components/forms/BookingForm'
import LoginForm from '../components/forms/LoginForm'
import SearchPropertiesForm from '../components/forms/SearchPropertiesForm'
import PropertyPriceFilter from '../components/forms/filters/PropertyPriceFilter'
import PropertyTypeFilter from '../components/forms/filters/PropertyTypeFilter'
import { useCreateBooking } from '../hooks/useCreateBooking'
import { renderWithApp } from './test-utils'

vi.mock('../hooks/useCreateBooking', () => ({ useCreateBooking: vi.fn() }))

describe('forms and search filters', () => {
  beforeEach(() => {
    useCreateBooking.mockReturnValue({
      submitCreateBooking: vi.fn().mockResolvedValue({ id: 21 }),
      isCreating: false,
    })
  })

  it('submits the entered login credentials and disables while loading', () => {
    const onSubmit = vi.fn()
    const { rerender } = render(<LoginForm onSubmit={onSubmit} isLoading />)

    expect(screen.getByRole('button', { name: '' })).toBeDisabled()
    rerender(<LoginForm onSubmit={onSubmit} />)

    fireEvent.change(screen.getByPlaceholderText('Enter your username'), {
      target: { value: 'renter' },
    })
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'safe-password' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))

    expect(onSubmit).toHaveBeenCalledWith({ username: 'renter', password: 'safe-password' })
  })

  it('validates paired search dates and applies valid search criteria', async () => {
    renderWithApp(<SearchPropertiesForm />)

    fireEvent.change(screen.getByLabelText('Check-in'), {
      target: { value: '2099-01-02' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(screen.getByText('Please enter both check-in and check-out dates.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Location'), {
      target: { value: 'Vancouver' },
    })
    fireEvent.change(screen.getByLabelText('Check-out'), {
      target: { value: '2099-01-04' },
    })
    fireEvent.change(screen.getByLabelText('Guests'), {
      target: { value: '3' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('earthbnb_search_filters'))).toMatchObject({
        search: 'Vancouver',
        check_in_date: '2099-01-02',
        check_out_date: '2099-01-04',
        guests: 3,
        page: 1,
      })
    })
  })

  it('updates property type and clamps the minimum price to the maximum', async () => {
    renderWithApp(
      <>
        <PropertyTypeFilter />
        <PropertyPriceFilter />
      </>,
    )

    fireEvent.change(screen.getByLabelText('Property Type'), {
      target: { value: 'villa' },
    })
    fireEvent.change(screen.getByLabelText('Maximum price'), {
      target: { value: '300' },
    })
    fireEvent.change(screen.getByLabelText('Minimum price'), {
      target: { value: '500' },
    })

    expect(screen.getByText('$300 - $300')).toBeInTheDocument()
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('earthbnb_search_filters'))).toMatchObject({
        property_type: 'villa',
        min_price: 300,
        max_price: 300,
      })
    })
  })

  it('calculates booking totals and submits valid booking details', async () => {
    const submitCreateBooking = vi.fn().mockResolvedValue({ id: 8 })
    const showToastNotification = vi.fn()
    useCreateBooking.mockReturnValue({ submitCreateBooking, isCreating: false })

    renderWithApp(
      <BookingForm property={{ id: 8, max_guests: 4, price_per_night: '125' }} />,
      { showToastNotification },
    )

    fireEvent.change(screen.getByLabelText('Check-in'), {
      target: { value: '2099-01-10' },
    })
    fireEvent.change(screen.getByLabelText('Check-out'), {
      target: { value: '2099-01-12' },
    })
    fireEvent.change(screen.getByLabelText('Guests'), {
      target: { value: '2' },
    })

    expect(screen.getByText('$125.00 x 2 nights')).toBeInTheDocument()
    expect(screen.getAllByText('$250.00')).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'Book Now' }))

    await waitFor(() => {
      expect(submitCreateBooking).toHaveBeenCalledWith({
        propertyId: 8,
        checkInDate: '2099-01-10',
        checkOutDate: '2099-01-12',
        numGuests: 2,
      })
    })
    expect(await screen.findByText('Booking created successfully!')).toBeInTheDocument()
  })

  it('rejects bookings above the property guest limit', () => {
    const submitCreateBooking = vi.fn()
    const showToastNotification = vi.fn()
    useCreateBooking.mockReturnValue({ submitCreateBooking, isCreating: false })

    renderWithApp(
      <BookingForm property={{ id: 8, max_guests: 2, price_per_night: 100 }} />,
      { showToastNotification },
    )

    fireEvent.change(screen.getByLabelText('Check-in'), {
      target: { value: '2099-01-10' },
    })
    fireEvent.change(screen.getByLabelText('Check-out'), {
      target: { value: '2099-01-12' },
    })
    fireEvent.change(screen.getByLabelText('Guests'), {
      target: { value: '3' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Book Now' }))

    expect(screen.getByText('Please enter between 1 and 2 guests.')).toBeInTheDocument()
    expect(submitCreateBooking).not.toHaveBeenCalled()
    expect(showToastNotification).toHaveBeenCalledWith(
      'Please enter between 1 and 2 guests.',
      'error',
    )
  })

  it('rejects a checkout date that is not after check-in', () => {
    const submitCreateBooking = vi.fn()
    const showToastNotification = vi.fn()
    useCreateBooking.mockReturnValue({ submitCreateBooking, isCreating: false })

    renderWithApp(
      <BookingForm property={{ id: 8, max_guests: 2, price_per_night: 100 }} />,
      { showToastNotification },
    )

    fireEvent.change(screen.getByLabelText('Check-in'), {
      target: { value: '2099-01-12' },
    })
    fireEvent.change(screen.getByLabelText('Check-out'), {
      target: { value: '2099-01-10' },
    })
    fireEvent.change(screen.getByLabelText('Guests'), {
      target: { value: '2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Book Now' }))

    expect(screen.getByText('Check-out must be after check-in.')).toBeInTheDocument()
    expect(submitCreateBooking).not.toHaveBeenCalled()
    expect(showToastNotification).toHaveBeenCalledWith(
      'Check-out must be after check-in.',
      'error',
    )
  })
})
