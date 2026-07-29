import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateBook } from "../../services/api";

export function useUpdateBook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, bookData }) => updateBook(id, bookData),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      if (variables?.id) {
        queryClient.invalidateQueries({ queryKey: ["book", variables.id] });
      }
    },
  });
}

export default useUpdateBook;
