"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { RequestError, send } from "@/lib/api-client";
import { openFresh } from "@/lib/navigate";
import styles from "@/components/console/Sidebar.module.css";

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setPending(true);
    setError(null);
    try {
      await send("POST", "/auth/sign-out");
      openFresh("/sign-in");
    } catch (failure) {
      // Never suggest the session has ended unless the server confirmed it.
      setError(failure instanceof RequestError ? failure.message : "Could not sign out. Try again.");
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className={styles.link} onClick={signOut} disabled={pending}>
        <LogOut size={20} aria-hidden />
        Sign out
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
