import { useQuery } from "@tanstack/react-query";
import { getMeUser } from "../../services/api";

export function useCurrentUser() {
  const token = localStorage.getItem("token");

  return useQuery({
    queryKey: ["currentUser"],
    queryFn: getMeUser,
    enabled: Boolean(token),
    retry: false,
    staleTime: 1000 * 60 * 15,
  });
}

export default useCurrentUser;
