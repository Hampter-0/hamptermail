export class NoPermissionError extends Error {
  constructor() {
    super("You don't have the right to do this in this mailbox");
  }
}
