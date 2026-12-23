import { useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { navItemClasses } from "../../../components/ui/nav-item-classes.js";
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
    <button type="button" className={navItemClasses} onClick={() => void handleClick()}>
      <LogOut /> {label}
    </button>
  );
}
