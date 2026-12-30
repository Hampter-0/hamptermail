import { UPDATE_COMMAND } from "@hamptermail/shared";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";

export function CopyCommandButton() {
  const [result, setResult] = useState<"copied" | "failed">();

  async function copy() {
    try {
      await navigator.clipboard.writeText(UPDATE_COMMAND);
      setResult("copied");
    } catch {
      // Browsers only allow it over https.
      setResult("failed");
    }
  }

  let label = (
    <>
      <Copy /> Copy update command
    </>
  );
  if (result === "copied") {
    label = (
      <>
        <Check /> Copied
      </>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => void copy()}>{label}</Button>
      {result === "failed" && (
        <p className="text-sm text-danger">Your browser won't copy it. Select it above.</p>
      )}
    </div>
  );
}
