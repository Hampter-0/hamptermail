import { describe, expect, it } from "vitest";
import { sendFailure } from "./smtp-sender.js";

describe("sendFailure", () => {
  it.each([
    [{ code: "EAUTH", responseCode: 535 }, "WRONG_PASSWORD"],
    [{ code: "EMESSAGE", responseCode: 552 }, "TOO_LARGE"],
    [{ message: "Message size exceeds fixed limit" }, "TOO_LARGE"],
    [{ code: "EENVELOPE", responseCode: 550, response: "550 No such user" }, "REFUSED"],
    [{ code: "ESOCKET", message: "self-signed certificate" }, "UNTRUSTED_CERTIFICATE"],
    [{ code: "ECONNECTION", message: "connect ECONNREFUSED" }, "UNREACHABLE"],
  ])("%o is %s", (error, reason) => {
    expect(sendFailure(error).reason).toBe(reason);
  });
});
