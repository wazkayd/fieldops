import type { Problem } from "@fieldops/api-types";

/** A failed request, with wording that can be shown to the person as it is. */
export class RequestError extends Error {
  constructor(
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "RequestError";
  }
}

/** Sends a change from the browser, through this site's own /api address. */
export async function send<Data = void>(
  method: "POST" | "PUT",
  path: string,
  body?: unknown,
): Promise<Data> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new RequestError("We could not reach the server. Check your connection and try again.");
  }
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as Partial<Problem> | null;
    throw new RequestError(
      typeof problem?.detail === "string" ? problem.detail : "Something went wrong. Please try again.",
      problem?.fields ?? {},
    );
  }
  return (response.status === 204 ? undefined : await response.json()) as Data;
}
