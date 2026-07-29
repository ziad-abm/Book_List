import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createUser } from "../../services/api";

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userData) => createUser(userData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

export default useCreateUser;
