export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="text-2xl font-semibold tracking-wide text-accede">
        accede
      </h1>
      <p className="mt-4 text-sm text-neutral-400">
        Phase 1 foundation — API at{" "}
        <code className="font-mono text-neutral-300">/api/v1/health</code>
      </p>
    </main>
  );
}
