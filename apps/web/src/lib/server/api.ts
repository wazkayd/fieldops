import "server-only";
import type { User } from "@fieldops/api-types";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const API_URL = process.env.API_URL ?? "http://localhost:8000";

export type Loaded<Data> = { ok: true; data: Data } | { ok: false; reason: "forbidden" | "unavailable" };

/**
 * Reads from the API as the visitor, by passing on their cookies. The API decides what they may
 * see: nothing in the website is a security boundary. Anyone not signed in goes to sign-in.
 */
export async function load<Data>(path: string): Promise<Loaded<Data>> {
  const cookie = (await cookies()).toString();
  if (!cookie) redirect("/sign-in");

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: { cookie },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    return { ok: false, reason: "unavailable" };
  }
  if (response.status === 401) redirect("/sign-in");
  if (response.status === 403) return { ok: false, reason: "forbidden" };
  if (!response.ok) return { ok: false, reason: "unavailable" };
  return { ok: true, data: (await response.json()) as Data };
}

/** Asked at most once while a page is being prepared. */
export const loadCurrentUser = cache(() => load<User>("/auth/me"));
