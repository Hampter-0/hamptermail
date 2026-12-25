import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../../lib/api.js";

async function readFile(url: string) {
  const response = await apiFetch(url);
  return response.blob();
}

export function useFile(url: string) {
  return useQuery({ queryKey: ["attachment", url], queryFn: () => readFile(url), gcTime: 0 });
}

export function useTextFile(url: string) {
  return useQuery({
    queryKey: ["attachment-text", url],
    queryFn: async () => (await readFile(url)).text(),
    gcTime: 0,
  });
}
