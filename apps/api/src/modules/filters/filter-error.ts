import type { FilterFailure } from "@hamptermail/shared";

const statuses = { CHANGED: 409, TWO_AUTO_REPLIES: 409, REFUSED: 422 };

export class FilterError extends Error {
  constructor(
    readonly reason: FilterFailure,
    message = "Could not save the filters",
  ) {
    super(message);
  }

  get status() {
    return statuses[this.reason];
  }
}
