import { useQuery } from "@tanstack/react-query";
import { getBook } from "../../services/api";

export function useBook(bookId) {
  return useQuery({
    queryKey: ["book", bookId],
    queryFn: () => getBook(bookId),
    enabled: Boolean(bookId),
  });
}

export default useBook;
