import "server-only";
import { z } from "zod";

const secondaryLimit = z.object({
  message: z.string().regex(/secondary rate limit/i),
});

function wholeSeconds(value: string | null) {
  if (value === null || !/^\d+$/.test(value)) return undefined;
  const seconds = Number(value);
  return Number.isSafeInteger(seconds) ? seconds : undefined;
}

function retryDelay(headers: Headers) {
  const delay = wholeSeconds(headers.get("Retry-After"));
  if (delay !== undefined) return delay;

  if (headers.get("X-RateLimit-Remaining") !== "0") return undefined;
  const reset = wholeSeconds(headers.get("X-RateLimit-Reset"));
  if (reset === undefined) return undefined;

  // Reset is an absolute Unix timestamp in seconds, not a delay.
  const remaining = Math.ceil(reset - Date.now() / 1000);
  return remaining > 0 ? remaining : undefined;
}

export async function classifyGitHubLimit(response: Response) {
  const { status, headers } = response;
  if (status !== 403 && status !== 429) return null;

  if (
    status === 403 &&
    headers.get("X-RateLimit-Remaining") !== "0" &&
    !headers.has("Retry-After")
  ) {
    // A secondary limit can apply even when the primary quota has room.
    const body: unknown = await response.json().catch((error) => {
      if (error instanceof SyntaxError) return null;
      throw error;
    });
    if (!secondaryLimit.safeParse(body).success) return null;
  }

  const error = { ok: false, code: "github_rate_limited" } as const;
  const retryAfterSeconds = retryDelay(headers);
  if (retryAfterSeconds === undefined) return error;
  return { ...error, retryAfterSeconds };
}
