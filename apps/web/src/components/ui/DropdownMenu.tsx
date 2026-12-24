import { DropdownMenu as MenuPrimitive } from "radix-ui";
import type { ReactNode } from "react";

export interface DropdownMenuItem {
  // Tells items with the same label apart.
  id?: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
}

interface DropdownMenuProps {
  trigger: ReactNode;
  header?: ReactNode;
  side?: "top" | "bottom";
  items: DropdownMenuItem[];
  // For when choosing something moves the focus itself.
  keepFocus?: boolean;
}

export function DropdownMenu({
  trigger,
  header,
  items,
  side = "top",
  keepFocus = false,
}: DropdownMenuProps) {
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger asChild>{trigger}</MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          side={side}
          align="start"
          sideOffset={6}
          collisionPadding={8}
          onCloseAutoFocus={(event) => {
            if (keepFocus) {
              event.preventDefault();
            }
          }}
          className="z-50 max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] min-w-56 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          {header && (
            <>
              <div className="px-2.5 py-2">{header}</div>
              <MenuPrimitive.Separator className="my-1 h-px bg-border" />
            </>
          )}
          {items.map(({ id, label, icon, onSelect }) => (
            <MenuPrimitive.Item
              key={id ?? label}
              onSelect={onSelect}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-text outline-none select-none data-[highlighted]:bg-border/70 [&_svg]:size-4 [&_svg]:text-text-muted"
            >
              {icon}
              {label}
            </MenuPrimitive.Item>
          ))}
        </MenuPrimitive.Content>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
