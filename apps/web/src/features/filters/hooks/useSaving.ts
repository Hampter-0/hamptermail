import { useState } from "react";
import { filterErrorText } from "../filters.api.js";

// For changes that are saved right away, without a dialog.
export function useSaving() {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();

  async function run(task: () => Promise<void>) {
    setPending(true);
    setFailure(undefined);
    try {
      await task();
    } catch (error) {
      setFailure(filterErrorText(error));
    }
    setPending(false);
  }

  return { pending, failure, run: (task: () => Promise<void>) => void run(task) };
}
