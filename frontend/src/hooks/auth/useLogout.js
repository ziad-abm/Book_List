import { useQueryClient } from "@tanstack/react-query";

export function useLogout() {
  const queryClient = useQueryClient();

  const logout = () => {
    localStorage.removeItem("token");
    queryClient.removeQueries({ queryKey: ["currentUser"] });
    queryClient.clear();
  };

  return logout;
}

export default useLogout;
