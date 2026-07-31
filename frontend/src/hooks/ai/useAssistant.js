import { useMutation } from "@tanstack/react-query";
import { askAssistant } from "../../services/api";

export function useAssistant() {
  return useMutation({
    mutationFn: (message) => askAssistant(message),
  });
}

export default useAssistant;
