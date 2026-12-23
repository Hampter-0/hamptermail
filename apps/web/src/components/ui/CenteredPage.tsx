import type { ReactNode } from "react";

interface CenteredPageProps {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}

export function CenteredPage({ title, description, children }: CenteredPageProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-9 flex flex-col items-center gap-7 text-center">
          <img src="/favicon.svg" alt="" className="size-24" />
          <div className="space-y-2">
            <h1 className="text-3xl font-normal tracking-tight">{title}</h1>
            {description && <p className="text-sm text-text-muted">{description}</p>}
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
