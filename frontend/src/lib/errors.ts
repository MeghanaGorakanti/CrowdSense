import { ApiError } from "./api";

// FastAPI reports HTTPException as {detail: "message"} and request-validation
// failures as {detail: [{msg, ...}]}. Turn any failure into a human sentence.
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const detail = (error.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string" && detail.trim()) return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: unknown };
      if (typeof first?.msg === "string") return first.msg.replace(/^Value error,\s*/, "");
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
