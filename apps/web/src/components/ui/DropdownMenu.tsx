import { DropdownMenu as MenuPrimitive } from "radix-ui";
import type { ReactNode } from "react";

export interface DropdownMenuItem {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
}

interface DropdownMenuProps {
  trigger: ReactNode;
  header: ReactNode;
  items: DropdownMenuItem[];
}

export function DropdownMenu({ trigger, header, items }: DropdownMenuProps) {
  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger asChild>{trigger}</MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Content
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          className="z-50 min-w-56 rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40"
        >
          <div className="px-2.5 py-2">{header}</div>
          <MenuPrimitive.Separator className="my-1 h-px bg-border" />
          {items.map(({ label, icon, onSelect }) => (
            <MenuPrimitive.Item
              key={label}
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
