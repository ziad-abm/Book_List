import { useMutation, useQueryClient } from "@tanstack/react-query";
import { registerUser } from "../../services/api";

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userData) => registerUser(userData),
    onSuccess: (data) => {
      if (data?.access_token) {
        localStorage.setItem("token", data.access_token);
      }
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });
}

export default useRegister;
