import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBook } from "../../services/api";

export function useCreateBook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookData) => createBook(bookData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
  });
}

export default useCreateBook;
