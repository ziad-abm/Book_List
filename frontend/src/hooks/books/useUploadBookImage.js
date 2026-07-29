import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadBookImage } from "../../services/api";

export function useUploadBookImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, file }) => uploadBookImage(id, file),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: ["book", variables.id] });
      }
    },
  });
}

export default useUploadBookImage;
