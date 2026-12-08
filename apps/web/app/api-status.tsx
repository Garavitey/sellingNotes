import { HealthResponse } from "@sellingnotes/shared";
import { apiBaseUrl } from "@/lib/config";

async function isApiUp(url: string): Promise<boolean> {
  try {
    const res = await fetch(url);
    return HealthResponse.safeParse(await res.json()).success;
  } catch {
    return false;
  }
}

/** Scaffold smoke check: calls GET /api/health on apps/api. Step 3 removes this. */
export async function ApiStatus() {
  const url = `${apiBaseUrl()}/api/health`;
  return (await isApiUp(url)) ? (
    <p>API: connected ({url})</p>
  ) : (
    <p>API: not reachable at {url}. Run npm run dev from the repo root.</p>
  );
}
