import { Suspense } from "react";
import { ApiStatus } from "./api-status";

// Placeholder only. The real storefront is built in Steps 3 and 5a (see PLAN.md).
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold">sellingNotes</h1>
      <p>The project scaffold is running.</p>
      <Suspense fallback={<p>API: checking…</p>}>
        <ApiStatus />
      </Suspense>
    </main>
  );
}
