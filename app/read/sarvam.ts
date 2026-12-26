import { getUser } from "@/lib/session";

/**
 * What every Sarvam call from the Reading Space shares. The key stays on the
 * server. TODO: use lib/sarvam/ once it exists.
 */
export const fail = (problem: string, status: number) =>
  Response.json({ problem }, { status });

/** Returns the key, or the response to send instead. */
export async function sarvamKey(request: Request): Promise<string | Response> {
  // Only our own pages may spend our credits from a browser.
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host"))
    return fail("forbidden", 403);
  // And only for someone who is logged in.
  if (!(await getUser())) return fail("forbidden", 401);
  return process.env.SARVAM_API_KEY || fail("no-key", 503);
}

export async function callSarvam<T>(
  path: string,
  key: string,
  body: FormData | object,
): Promise<T | null> {
  const form = body instanceof FormData;
  // A dropped connection gets one more try. A refusal from Sarvam does not.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(`https://api.sarvam.ai/${path}`, {
        method: "POST",
        headers: {
          "api-subscription-key": key,
          ...(form ? {} : { "Content-Type": "application/json" }),
        },
        body: form ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
      if (response.ok) return (await response.json()) as T;
      console.error(`Sarvam ${path} failed:`, response.status);
      break;
    } catch {
      console.error(`Sarvam ${path} could not be reached (try ${attempt}).`);
    }
  }
  return null;
}
