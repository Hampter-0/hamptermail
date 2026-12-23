import { useLocation } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Brand } from "./Brand.js";
import { Sidebar, type SidebarProps } from "./Sidebar.js";

export function MobileSidebar(props: SidebarProps) {
  // Remembers where it was opened, so going to another page closes it.
  const { pathname } = useLocation();
  const [openedAt, setOpenedAt] = useState<string>();

  function changeOpen(open: boolean) {
    setOpenedAt(undefined);
    if (open) {
      setOpenedAt(pathname);
    }
  }

  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2 md:hidden">
      <Dialog.Root open={openedAt === pathname} onOpenChange={changeOpen}>
        <Dialog.Trigger asChild>
          <Button variant="ghost" size="icon" aria-label="Open menu">
            <Menu />
          </Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-72 shadow-2xl shadow-black/50"
          >
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <Sidebar {...props} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Brand />
    </header>
  );
}
