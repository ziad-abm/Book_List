import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteUser } from "../../services/api";

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export default useDeleteUser;
