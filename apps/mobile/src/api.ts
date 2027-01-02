import type { Problem } from "@fieldops/api-types";
import Constants from "expo-constants";

const API_PORT = 8000;
const TIMEOUT_MS = 8000;

/**
 * Where the FieldOps server is. Released builds set EXPO_PUBLIC_API_URL. During development the
 * phone loads the app from your computer, so the server is assumed to be on that same computer.
 */
export function resolveApiUrl(
  configured: string | undefined,
  developmentHost: string | undefined,
): string | null {
  if (configured) return configured.replace(/\/+$/, "");
  const host = developmentHost?.split(":")[0];
  return host ? `http://${host}:${API_PORT}` : null;
}

export const apiUrl = resolveApiUrl(
  process.env.EXPO_PUBLIC_API_URL,
  Constants.expoConfig?.hostUri,
);

/** A failed request, with wording that can be shown to the person as it is. */
export class RequestError extends Error {
  constructor(
    message: string,
    /** The server's status code, or null when it could not be reached. */
    readonly status: number | null,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "RequestError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  token?: string;
}

export async function request<Data = void>(
  path: string,
  { method = "GET", body, token }: RequestOptions = {},
): Promise<Data> {
  const unreachable = () =>
    new RequestError("The FieldOps server cannot be reached. Check your connection.", null);
  if (!apiUrl) throw unreachable();

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      // The app sends its token itself. Cookies must not sign anyone in behind its back.
      credentials: "omit",
      signal: controller.signal,
    });
    const text = await response.text();
    if (response.ok) return (text ? JSON.parse(text) : undefined) as Data;

    let problem: Partial<Problem> = {};
    try {
      problem = JSON.parse(text) as Partial<Problem>;
    } catch {
      // Not one of our own answers, for example a host's error page.
    }
    throw new RequestError(
      typeof problem.detail === "string"
        ? problem.detail
        : "Something went wrong. Please try again.",
      response.status,
      problem.fields ?? {},
    );
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw unreachable();
  } finally {
    clearTimeout(timer);
  }
}

/** True when the server and its database both answer. */
export async function isServerReady(): Promise<boolean> {
  try {
    await request("/health/ready");
    return true;
  } catch {
    return false;
  }
}
