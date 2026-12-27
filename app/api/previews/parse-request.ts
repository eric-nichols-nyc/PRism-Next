import { readPreviewLimits } from "../../../lib/github/preview-limits";
import {
  parsePullRequestUrl,
  previewRequestSchema,
} from "../../../lib/schemas/preview-request";

function previewError(status: 400 | 415 | 500, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function parsePreviewRequest(request: Request) {
  const contentType = request.headers.get("content-type");
  const mediaType = contentType?.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json") {
    return previewError(
      415,
      "unsupported_media_type",
      "Send JSON with the Content-Type header set to application/json.",
    );
  }

  // Malformed JSON and an invalid body shape both require the same correction.
  const body: unknown = await request.json().catch(() => null);
  const result = previewRequestSchema.safeParse(body);
  if (!result.success) {
    return previewError(
      400,
      "invalid_request",
      'Send a JSON object with only a URL, for example {"url":"https://github.com/owner/repo/pull/123"}.',
    );
  }

  const pullRequest = parsePullRequestUrl(result.data.url);
  if (!pullRequest) {
    return previewError(
      400,
      "invalid_pr_url",
      "Use a GitHub pull request URL like https://github.com/owner/repo/pull/123.",
    );
  }

  const limits = readPreviewLimits();
  if (!limits) {
    return previewError(
      500,
      "preview_unavailable",
      "Preview is temporarily unavailable. Please try again later.",
    );
  }

  return { pullRequest, limits };
}
