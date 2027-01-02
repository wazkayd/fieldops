import type { PhoneSession, User } from "@fieldops/api-types";
import * as SecureStore from "expo-secure-store";
import { RequestError, request } from "./api";

/** The phone's own encrypted storage (Keychain on iPhone, Keystore on Android). */
const KEY = "fieldops.session";

export interface Session {
  token: string;
  user: User;
}

export async function signIn(email: string, password: string): Promise<Session> {
  const { token, user } = await request<PhoneSession>("/auth/phone/sign-in", {
    method: "POST",
    body: { email, password },
  });
  const session = { token, user };
  await SecureStore.setItemAsync(KEY, JSON.stringify(session));
  return session;
}

export async function readSavedSession(): Promise<Session | null> {
  try {
    const saved = await SecureStore.getItemAsync(KEY);
    return saved ? (JSON.parse(saved) as Session) : null;
  } catch {
    // Unreadable, for example after moving to a new phone: signing in again fixes it.
    return null;
  }
}

/**
 * Checks a saved session with the server. Without signal the person stays signed in with what the
 * phone already knows. Null means the server has ended the session.
 */
export async function refreshSession(session: Session): Promise<Session | null> {
  try {
    const user = await request<User>("/auth/me", { token: session.token });
    const fresh = { token: session.token, user };
    await SecureStore.setItemAsync(KEY, JSON.stringify(fresh));
    return fresh;
  } catch (error) {
    if (error instanceof RequestError && error.status === 401) {
      await SecureStore.deleteItemAsync(KEY);
      return null;
    }
    return session;
  }
}

/** Always signs out of this phone. Ending the session on the server needs signal. */
export async function signOut(session: Session): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
  try {
    await request("/auth/sign-out", { method: "POST", token: session.token });
  } catch {
    // Without signal the server's side runs out by itself; no device holds the token any more.
  }
}
