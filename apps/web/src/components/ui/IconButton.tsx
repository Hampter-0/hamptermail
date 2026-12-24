import type { ReactNode } from "react";
import { Button, type ButtonProps } from "./Button.js";

type IconButtonProps = Omit<ButtonProps, "size" | "variant" | "children"> & {
  label: string;
  icon: ReactNode;
};

export function IconButton({ label, icon, ...props }: IconButtonProps) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} title={label} {...props}>
      {icon}
    </Button>
  );
}
