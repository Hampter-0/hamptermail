import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { signOut } from "../session.api.js";

export function SignOutButton() {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    try {
      await signOut();
      await navigate({ to: "/login" });
    } catch {
      setFailed(true);
    }
  }

  let label = "Sign out";
  if (failed) {
    label = "Could not sign out, try again";
  }

  return (
    <Button variant="ghost" size="sm" onClick={() => void handleClick()}>
      {label}
    </Button>
  );
}
