import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { buttonClasses, type ButtonStyle } from "./button-classes.js";

type AnchorProps = ComponentProps<"a"> & ButtonStyle;

function ButtonAnchor({ variant, size, className, ...props }: AnchorProps) {
  return <a className={buttonClasses({ variant, size }, className)} {...props} />;
}

export const ButtonLink = createLink(ButtonAnchor);
