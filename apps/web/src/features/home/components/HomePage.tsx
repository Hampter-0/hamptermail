export function HomePage({ name }: { name: string }) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">Hi {name}</h1>
      <p className="mt-2 text-text-muted">There are no mailboxes yet.</p>
    </main>
  );
}
