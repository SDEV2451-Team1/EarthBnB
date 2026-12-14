import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createBooking } from '../api/bookings'
import { formatApiErrors } from '../utils/formatErrors'
import useNotification from './useNotification'

export function useCreateBooking() {
    const queryClient = useQueryClient()
    const { showToastNotification } = useNotification()

    const createBookingMutation = useMutation({
        mutationFn: async (bookingData) => {
            const response = await createBooking(bookingData)

            if (!response.ok) {
                const errors = await response.json().catch(() => null)
                throw new Error(errors ? formatApiErrors(errors) : 'Failed to create booking.')
            }

            return response.json()
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['bookings'] })
            queryClient.invalidateQueries({ queryKey: ['properties'] })
            showToastNotification('Booking created successfully!', 'success')
        },
        onError: (error) => {
            showToastNotification(error.message, 'error')
        },
    })

    return {
        submitCreateBooking: createBookingMutation.mutateAsync,
        isCreating: createBookingMutation.isPending,
        createError: createBookingMutation.error,
    }
}
