import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteBook } from "../../services/api";

export function useDeleteBook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteBook(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
  });
}

export default useDeleteBook;
