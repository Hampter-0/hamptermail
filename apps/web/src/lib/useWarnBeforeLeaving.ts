import { useEffect } from "react";

// The browser asks if you're sure when you close the page.
export function useWarnBeforeLeaving(isBusy: boolean) {
  useEffect(() => {
    if (!isBusy) {
      return;
    }
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [isBusy]);
}
