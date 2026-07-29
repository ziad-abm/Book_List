import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteBookImage } from "../../services/api";

export function useDeleteBookImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ bookId, imageId }) => deleteBookImage(bookId, imageId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      if (variables?.bookId) {
        queryClient.invalidateQueries({ queryKey: ["book", variables.bookId] });
      }
    },
  });
}

export default useDeleteBookImage;
