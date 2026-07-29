import { useMutation } from "@tanstack/react-query";
import { importBooks } from "../../services/api";

export function useImportBooks() {
  return useMutation({
    mutationFn: ({ query, limit }) => importBooks(query, limit),
  });
}

export default useImportBooks;
