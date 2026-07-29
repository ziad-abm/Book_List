import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateUser } from "../../services/api";

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, userData }) => updateUser(id, userData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export default useUpdateUser;
