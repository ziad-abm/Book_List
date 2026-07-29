import { useQuery } from "@tanstack/react-query";
import { getBooks } from "../../services/api";

export function useBooks(params = {}) {
  return useQuery({
    queryKey: ["books", params],
    queryFn: () => getBooks(params),
  });
}

export default useBooks;
