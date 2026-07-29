import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getImportStatus } from "../../services/api";

export function useImportStatus(jobId) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["importStatus", jobId],
    queryFn: () => getImportStatus(jobId),
    enabled: Boolean(jobId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "finished" || status === "failed") {
        if (status === "finished") {
          queryClient.invalidateQueries({ queryKey: ["books"] });
        }
        return false;
      }
      return 1000;
    },
  });
}

export default useImportStatus;
