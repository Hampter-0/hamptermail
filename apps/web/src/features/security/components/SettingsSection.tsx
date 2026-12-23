import type { ReactNode } from "react";
import { Card } from "../../../components/ui/Card.js";

interface SettingsSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-medium">{title}</h2>
        <p className="text-sm text-text-muted">{description}</p>
      </div>
      <Card>{children}</Card>
    </section>
  );
}
