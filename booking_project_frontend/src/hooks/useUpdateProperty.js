import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateProperty } from "../api/properties";

export function useUpdateProperty() {
  const queryClient = useQueryClient();

  const updatePropertyMutation = useMutation({
    mutationFn: ({ id, data }) => updateProperty(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["properties"] });
      queryClient.invalidateQueries({ queryKey: ["host-properties"] });
      queryClient.invalidateQueries({ queryKey: ["host-stats"] });
    },
  });

  return {
    submitUpdateProperty: updatePropertyMutation.mutateAsync,
    isUpdating: updatePropertyMutation.isPending,
    updateError: updatePropertyMutation.error,
  };
}

export default useUpdateProperty;
