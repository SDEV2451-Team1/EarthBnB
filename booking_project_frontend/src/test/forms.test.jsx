import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AddListingForm from '../components/forms/AddListingForm'
import BookingForm from '../components/forms/BookingForm'
import LoginForm from '../components/forms/LoginForm'
import RegisterForm from '../components/forms/RegisterForm'
import SearchPropertiesForm from '../components/forms/SearchPropertiesForm'
import PropertyPriceFilter from '../components/forms/filters/PropertyPriceFilter'
import PropertyTypeFilter from '../components/forms/filters/PropertyTypeFilter'
import { useCreateBooking } from '../hooks/useCreateBooking'
import { renderWithApp } from './test-utils'

const listingMocks = vi.hoisted(() => ({
  submitCreateProperty: vi.fn(),
  useAmenities: vi.fn(),
}))
vi.mock('../hooks/useProperties', () => ({
  useProperties: () => ({
    submitCreateProperty: listingMocks.submitCreateProperty,
    isCreating: false,
  }),
}))
vi.mock('../hooks/useAmenities', () => ({
  default: listingMocks.useAmenities,
  useAmenities: listingMocks.useAmenities,
}))

vi.mock('../hooks/useCreateBooking', () => ({ useCreateBooking: vi.fn() }))

function CurrentPath() {
  const location = useLocation()
  return <output>{location.pathname}</output>
}

function fillListingForm() {
  const values = {
    Title: '  Lakeside Cabin  ',
    Description: '  Quiet place by the lake.  ',
    'Property Type': 'house',
    Address: '  12 Shore Road  ',
    City: '  Banff  ',
    'State / Province': '  Alberta  ',
    'Postal Code': '  T1L 1A1  ',
    Country: '  Canada  ',
    Bedrooms: '2',
    Bathrooms: '1.5',
    'Max Guests': '4',
    'Price per Night': '175',
  }

  Object.entries(values).forEach(([label, value]) => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  })
}

describe('forms and search filters', () => {
  beforeEach(() => {
    listingMocks.submitCreateProperty.mockReset()
    listingMocks.submitCreateProperty.mockResolvedValue({ id: 21 })
    listingMocks.useAmenities.mockReset()
    listingMocks.useAmenities.mockReturnValue({
      amenities: [
        { id: 1, name: 'Wi-Fi', description: '' },
        { id: 2, name: 'Pool', description: '' },
        { id: 3, name: 'Parking', description: '' },
      ],
      isLoading: false,
      isError: false,
    })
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

  it('submits the entered registration details and selected role', () => {
    const onSubmit = vi.fn()
    render(<RegisterForm onSubmit={onSubmit} />)

    expect(screen.getByLabelText('Role')).toHaveValue('guest')

    fireEvent.change(screen.getByLabelText('Username'), {
      target: { value: 'newhost' },
    })
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'newhost@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'safe-password' },
    })
    fireEvent.change(screen.getByLabelText('Role'), {
      target: { value: 'host' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Register' }))

    expect(onSubmit).toHaveBeenCalledWith({
      username: 'newhost',
      email: 'newhost@example.com',
      password: 'safe-password',
      role: 'host',
    })
  })

  it('limits registration roles to guest and host', () => {
    render(<RegisterForm onSubmit={vi.fn()} />)

    const roles = screen.getAllByRole('option').map((option) => option.value)

    expect(roles).toEqual(['guest', 'host'])
  })

  it('prevents registration submissions while loading', () => {
    const onSubmit = vi.fn()
    render(<RegisterForm onSubmit={onSubmit} isLoading />)

    const button = screen.getByRole('button', { name: '' })

    expect(button).toBeDisabled()
    fireEvent.click(button)
    fireEvent.submit(button.closest('form'))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('validates required listing fields before calling the create hook', () => {
    const showToastNotification = vi.fn()
    renderWithApp(<AddListingForm />, { showToastNotification })

    fireEvent.click(screen.getByRole('button', { name: 'Create Listing' }))

    expect(screen.getByText('Please fill in all required fields.')).toBeInTheDocument()
    expect(listingMocks.submitCreateProperty).not.toHaveBeenCalled()
    expect(showToastNotification).toHaveBeenCalledWith(
      'Please fill in all required fields.',
      'error',
    )
  })

  it('submits normalized listing data, notifies success, and returns to the host page', async () => {
    const showToastNotification = vi.fn()
    renderWithApp(
      <>
        <AddListingForm />
        <CurrentPath />
      </>,
      { user: { id: 5, role: 'host' }, showToastNotification },
    )
    fillListingForm()
    fireEvent.click(screen.getByRole('button', { name: 'Create Listing' }))

    await waitFor(() => {
      expect(listingMocks.submitCreateProperty).toHaveBeenCalledWith({
        title: 'Lakeside Cabin',
        description: 'Quiet place by the lake.',
        property_type: 'house',
        address: '12 Shore Road',
        city: 'Banff',
        state_province: 'Alberta',
        postal_code: 'T1L 1A1',
        country: 'Canada',
        bedrooms: 2,
        bathrooms: 1.5,
        max_guests: 4,
        price_per_night: 175,
        status: 'draft',
        amenities: [],
      })
    })

    expect(showToastNotification).toHaveBeenCalledWith(
      'Property created successfully!',
      'success',
    )
    expect(screen.getByText('/hosts/5')).toBeInTheDocument()
  })

  it('toggles selected amenities and submits their IDs with the listing', async () => {
    renderWithApp(<AddListingForm />, {
      user: { id: 5, role: 'host' },
      showToastNotification: vi.fn(),
    })
    fillListingForm()

    fireEvent.click(screen.getByLabelText('Wi-Fi'))
    fireEvent.click(screen.getByLabelText('Parking'))
    fireEvent.click(screen.getByLabelText('Parking'))
    fireEvent.click(screen.getByLabelText('Pool'))
    fireEvent.click(screen.getByRole('button', { name: 'Create Listing' }))

    await waitFor(() => {
      expect(listingMocks.submitCreateProperty).toHaveBeenCalledWith(
        expect.objectContaining({ amenities: [1, 2] }),
      )
    })
  })

  it('renders loading, empty, and error states for listing amenities', () => {
    listingMocks.useAmenities.mockReturnValue({
      amenities: [],
      isLoading: true,
      isError: false,
    })
    const { rerender } = renderWithApp(<AddListingForm />)
    expect(screen.getByText('Loading amenities...')).toBeInTheDocument()

    listingMocks.useAmenities.mockReturnValue({
      amenities: [],
      isLoading: false,
      isError: false,
    })
    rerender(<AddListingForm />)
    expect(screen.getByText('No amenities available.')).toBeInTheDocument()

    listingMocks.useAmenities.mockReturnValue({
      amenities: [],
      isLoading: false,
      isError: true,
    })
    rerender(<AddListingForm />)
    expect(
      screen.getByText('Could not load amenities. You can still create the listing without them.'),
    ).toBeInTheDocument()
  })

  it('shows listing API errors and keeps the user on the form', async () => {
    listingMocks.submitCreateProperty.mockRejectedValue(new Error('Title is unavailable.'))
    const showToastNotification = vi.fn()
    renderWithApp(
      <>
        <AddListingForm />
        <CurrentPath />
      </>,
      { user: { id: 5, role: 'host' }, showToastNotification },
    )
    fillListingForm()
    fireEvent.click(screen.getByRole('button', { name: 'Create Listing' }))

    expect(await screen.findByText('Title is unavailable.')).toBeInTheDocument()
    expect(showToastNotification).toHaveBeenCalledWith('Title is unavailable.', 'error')
    expect(screen.getByText('/')).toBeInTheDocument()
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
    const maxPriceInput = screen.getByLabelText('Maximum price')
    fireEvent.change(maxPriceInput, {
      target: { value: '300' },
    })
    fireEvent.pointerUp(maxPriceInput)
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
