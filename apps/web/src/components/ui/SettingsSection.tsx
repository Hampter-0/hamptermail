import type { ReactNode } from "react";
import { Card } from "./Card.js";

interface SettingsSectionProps {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}

export function SettingsSection({ title, description, action, children }: SettingsSectionProps) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-medium">{title}</h2>
          <p className="text-sm text-text-muted">{description}</p>
        </div>
        {action}
      </div>
      <Card>{children}</Card>
    </section>
  );
}
