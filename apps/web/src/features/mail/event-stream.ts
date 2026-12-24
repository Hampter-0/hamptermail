import { mailEventSchema } from "@hamptermail/shared";

interface EventStreamHandlers {
  onMail: (mailboxId: string) => void;
  // Connected again after a gap, so anything can have changed.
  onReturn: () => void;
}

const TRY_AGAIN_MS = 30_000;

// Listens for new mail while the page is visible. A browser only allows about six connections to
// one server, so hidden tabs let go of theirs. Returns a function that stops it.
export function openEventStream({ onMail, onReturn }: EventStreamHandlers) {
  let source: EventSource | undefined;
  let retrying: number | undefined;
  let wasOpen = false;

  function close() {
    window.clearTimeout(retrying);
    source?.close();
    source = undefined;
  }

  function open() {
    close();
    const current = new EventSource("/api/events");
    source = current;
    current.addEventListener("open", () => {
      if (wasOpen) {
        onReturn();
      }
      wasOpen = true;
    });
    current.addEventListener("mail", (event: MessageEvent<string>) => {
      onMail(mailEventSchema.parse(JSON.parse(event.data)).mailboxId);
    });
    current.addEventListener("error", () => {
      // The browser tries again by itself, except after an error page.
      if (current.readyState === EventSource.CLOSED) {
        window.clearTimeout(retrying);
        retrying = window.setTimeout(open, TRY_AGAIN_MS);
      }
    });
  }

  function follow() {
    if (document.visibilityState === "hidden") {
      close();
      return;
    }
    open();
  }

  follow();
  document.addEventListener("visibilitychange", follow);
  return () => {
    document.removeEventListener("visibilitychange", follow);
    close();
  };
}
