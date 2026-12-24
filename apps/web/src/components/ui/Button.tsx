import type { ComponentProps } from "react";
import { buttonClasses, type ButtonStyle } from "./button-classes.js";

export type ButtonProps = ComponentProps<"button"> & ButtonStyle;

export function Button({ variant, size, type = "button", className, ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size }, className)} {...props} />;
}
