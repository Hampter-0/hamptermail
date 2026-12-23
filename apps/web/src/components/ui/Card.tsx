import type { ComponentProps } from "react";
import { cn } from "../../lib/cn.js";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-xl border border-border bg-panel-raised/40 p-5", className)}
      {...props}
    />
  );
}
