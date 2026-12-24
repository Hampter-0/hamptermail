import { ApiError } from "../../lib/api.js";

export function sendProblemText(error: unknown) {
  if (!(error instanceof ApiError)) {
    return "Could not send this. Check your connection.";
  }
  if (error.code === "TOO_LARGE") {
    return "This is too big for the mail server. Remove an attachment.";
  }
  if (error.code === "UPLOAD_GONE") {
    return "An attachment is no longer there. Remove the attachments and add them again.";
  }
  if (error.code === "REFUSED") {
    return `The mail server refused this message: ${error.message}`;
  }
  if (error.code === "WRONG_PASSWORD") {
    return "The mail server refused the saved password of this mailbox.";
  }
  if (error.code === "UNTRUSTED_CERTIFICATE") {
    return "The certificate of the mail server isn't trusted.";
  }
  if (error.code === "UNREACHABLE") {
    return "Could not reach the mail server for sending. Check its SMTP port under Settings, Domains.";
  }
  return "Could not send this. Try again.";
}
