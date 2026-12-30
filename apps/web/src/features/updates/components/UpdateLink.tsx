import { Link } from "@tanstack/react-router";
import { CircleArrowUp } from "lucide-react";
import { navItemClasses } from "../../../components/ui/nav-item-classes.js";
import { cn } from "../../../lib/cn.js";
import { useUpdateStatus } from "../hooks/useUpdates.js";

// Only there when there is something to update.
export function UpdateLink() {
  const { data } = useUpdateStatus();
  if (!data?.newer) {
    return null;
  }
  return (
    <Link to="/settings/updates" className={cn(navItemClasses, "text-accent-soft")}>
      <CircleArrowUp /> Update to {data.newer}
    </Link>
  );
}
