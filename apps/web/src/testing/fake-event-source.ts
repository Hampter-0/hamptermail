export class FakeEventSource extends EventTarget {
  static opened: FakeEventSource[] = [];
  static readonly CLOSED = 2;
  readyState = 1;

  constructor() {
    super();
    FakeEventSource.opened.push(this);
  }

  close() {
    this.readyState = FakeEventSource.CLOSED;
  }

  mail(mailboxId: string) {
    this.dispatchEvent(new MessageEvent("mail", { data: JSON.stringify({ mailboxId }) }));
  }
}
