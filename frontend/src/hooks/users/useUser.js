import { useQuery } from "@tanstack/react-query";
import { getUser } from "../../services/api";

export function useUser(userId) {
  return useQuery({
    queryKey: ["users", userId],
    queryFn: () => getUser(userId),
    enabled: Boolean(userId),
  });
}

export default useUser;
