export class NoPermissionError extends Error {
  constructor() {
    super("You can only read in this mailbox");
  }
}
