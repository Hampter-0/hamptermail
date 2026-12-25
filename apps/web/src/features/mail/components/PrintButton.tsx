import type { Message } from "@hamptermail/shared";
import { Printer } from "lucide-react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { isPhoneApp } from "../../../lib/phone.js";
import { useImageSender } from "../hooks/useImageSender.js";
import { trustedSender } from "../trusted-sender.js";
import { printMessage } from "../print-message.js";

interface PrintButtonProps {
  message: Message;
  // Whether you chose to see the images.
  showsImages: boolean;
}

export function PrintButton({ message, showsImages }: PrintButtonProps) {
  const { isTrusted } = useImageSender(trustedSender(message));
  if (isPhoneApp()) {
    return null;
  }
  return (
    <IconButton
      label="Print"
      icon={<Printer />}
      // A phone has no room for it, and hardly ever a printer.
      className="hidden md:inline-flex"
      onClick={() => {
        printMessage(message, showsImages || isTrusted);
      }}
    />
  );
}
