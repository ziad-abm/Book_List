import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginUser } from "../../services/api";

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials) => loginUser(credentials),
    onSuccess: (data) => {
      if (data?.access_token) {
        localStorage.setItem("token", data.access_token);
      }
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });
}

export default useLogin;
