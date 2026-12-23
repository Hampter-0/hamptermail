import { initials } from "../../lib/initials.js";

export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-deep text-[10px] font-semibold text-accent-pale select-none"
    >
      {initials(name)}
    </span>
  );
}
