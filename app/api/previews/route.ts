import { lookupPullRequest } from "../../../lib/github/lookup-pull-request";
import { checkPreviewSize } from "../../../lib/github/preview-limits";
import { parsePreviewRequest } from "./parse-request";
import { previewJson } from "./response";

const lookupErrors = {
  pr_unavailable: {
    status: 404,
    message:
      "Check that the pull request URL is current and publicly accessible.",
  },
  github_rate_limited: {
    status: 429,
    message: "GitHub's request limit was reached. Please try again later.",
  },
  invalid_github_response: {
    status: 502,
    message:
      "PRism couldn't verify the pull request data. Try previewing it again.",
  },
  github_unavailable: {
    status: 502,
    message: "GitHub couldn't complete the lookup. Please try again later.",
  },
  github_timeout: {
    status: 504,
    message: "GitHub took too long to respond. Please try again.",
  },
};

export async function POST(request: Request) {
  const input = await parsePreviewRequest(request);
  if (input instanceof Response) return input;

  const result = await lookupPullRequest(input.pullRequest);
  if (!result.ok) {
    const { status, message } = lookupErrors[result.code];
    const error = { code: result.code, message };
    if ("retryAfterSeconds" in result) {
      const { retryAfterSeconds } = result;
      const response = previewJson(
        { error: { ...error, retryAfterSeconds } },
        status,
      );
      response.headers.set("Retry-After", String(retryAfterSeconds));
      return response;
    }
    return previewJson({ error }, status);
  }

  const sizeError = checkPreviewSize(result.preview, input.limits);
  if (sizeError) return previewJson({ error: sizeError }, 422);

  return previewJson(result.preview);
}
