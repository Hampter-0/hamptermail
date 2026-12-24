import { Fragment, type ReactNode } from "react";
import { Dialog } from "../../../components/ui/Dialog.js";
import { shortcutGroups } from "../shortcuts.js";

interface ShortcutsDialogProps {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ShortcutsDialog(props: ShortcutsDialogProps) {
  return (
    <Dialog title="Keyboard shortcuts" {...props}>
      {shortcutGroups.map(({ title, shortcuts }) => (
        <section key={title} className="space-y-2">
          <h3 className="text-xs text-text-muted">{title}</h3>
          <dl className="grid grid-cols-[1fr_auto] items-center gap-y-1.5 text-sm">
            {shortcuts.map(({ keys, label }) => (
              <Fragment key={label}>
                <dt>{label}</dt>
                <dd className="flex justify-end gap-1">
                  {keys.map((key) => (
                    <kbd
                      key={key}
                      className="min-w-6 rounded border border-border bg-panel-raised px-1.5 py-0.5 text-center font-sans text-xs"
                    >
                      {key}
                    </kbd>
                  ))}
                </dd>
              </Fragment>
            ))}
          </dl>
        </section>
      ))}
    </Dialog>
  );
}
