import { useContext } from "react";
import { OutboxContext } from "../outbox-context.js";

export function useOutbox() {
  const outbox = useContext(OutboxContext);
  if (!outbox) {
    throw new Error("There is no outbox around this");
  }
  return outbox;
}
