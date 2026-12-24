import { mailEventSchema } from "@hamptermail/shared";

interface EventStreamHandlers {
  onMail: (mailboxId: string) => void;
  // Connected again after a gap, so anything can have changed.
  onReturn: () => void;
}

const TRY_AGAIN_MS = 30_000;

// Listens for new mail. A browser only allows about six connections to one server, so hidden tabs
// let go of theirs, except the one that was told to keep it open.
export function openEventStream({ onMail, onReturn }: EventStreamHandlers) {
  let source: EventSource | undefined;
  let retrying: number | undefined;
  let wasOpen = false;
  let staysOpen = false;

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
    if (staysOpen && source && source.readyState !== EventSource.CLOSED) {
      return;
    }
    if (!staysOpen && document.visibilityState === "hidden") {
      close();
      return;
    }
    open();
  }

  follow();
  document.addEventListener("visibilitychange", follow);
  return {
    keepOpen: () => {
      staysOpen = true;
      follow();
    },
    stop: () => {
      document.removeEventListener("visibilitychange", follow);
      close();
    },
  };
}
