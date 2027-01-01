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

/** True when the server and its database both answer. */
export async function isServerReady(baseUrl: string | null = apiUrl): Promise<boolean> {
  if (!baseUrl) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl}/health/ready`, { signal: controller.signal });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
