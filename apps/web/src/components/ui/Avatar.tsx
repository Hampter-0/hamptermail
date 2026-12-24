import { cn } from "../../lib/cn.js";
import { initials } from "../../lib/initials.js";

const sizes = {
  sm: "size-6 text-[10px]",
  md: "size-8 text-xs",
  lg: "size-16 text-xl",
};

interface AvatarProps {
  name: string;
  image?: string | null;
  size?: keyof typeof sizes;
}

export function Avatar({ name, image, size = "sm" }: AvatarProps) {
  if (image) {
    return (
      <img src={image} alt="" className={cn("shrink-0 rounded-full object-cover", sizes[size])} />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-accent-deep font-semibold text-accent-pale select-none",
        sizes[size],
      )}
    >
      {initials(name)}
    </span>
  );
}
