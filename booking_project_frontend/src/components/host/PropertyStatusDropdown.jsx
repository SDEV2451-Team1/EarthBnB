import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateProperty } from '../../api/properties'
import useNotification from '../../hooks/useNotification'

export default function PropertyStatusDropdown({ property }) {
    const queryClient = useQueryClient()
    const { showToastNotification } = useNotification()

    const statuses = ['published', 'draft', 'paused', 'archived']

    const statusColors = {
        published: 'badge-success',
        draft: 'badge-ghost',
        paused: 'badge-warning',
        archived: 'badge-neutral',
    }

    const updateStatusMutation = useMutation({
        mutationFn: (status) => updateProperty(property.id, { status }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['host-properties'] })
            queryClient.invalidateQueries({ queryKey: ['properties'] })
            showToastNotification('Property status updated successfully!', 'success')
        },
        onError: (error) => {
            showToastNotification(error.message, 'error')
        },
    })

    return (
        <div className="dropdown">
            <button
                type="button"
                className={`badge ${statusColors[property.status]} capitalize cursor-pointer`}
                disabled={updateStatusMutation.isPending}
            >
                {updateStatusMutation.isPending
                    ? <span className="loading loading-spinner loading-xs" />
                    : property.status}
            </button>

            <ul className="dropdown-content menu bg-base-100 rounded-box shadow z-10 w-32 p-2">
                {statuses.map(status => (
                    <li key={status}>
                        <button
                            type="button"
                            className="capitalize"
                            disabled={status === property.status || updateStatusMutation.isPending}
                            onClick={() => updateStatusMutation.mutate(status)}
                        >
                            {status}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    )
}
