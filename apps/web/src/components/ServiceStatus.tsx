"use client";

import { CircleCheck, LoaderCircle, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import styles from "./ServiceStatus.module.css";

type State = "checking" | "ready" | "unavailable";

const messages: Record<State, string> = {
  checking: "Checking the FieldOps server…",
  ready: "Server and database are running",
  unavailable: "The FieldOps server is not available right now",
};

const icons = { checking: LoaderCircle, ready: CircleCheck, unavailable: TriangleAlert };

async function fetchState(): Promise<State> {
  try {
    const response = await fetch("/api/health/ready", { cache: "no-store" });
    return response.ok ? "ready" : "unavailable";
  } catch {
    return "unavailable";
  }
}

export function ServiceStatus() {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    let current = true;
    void fetchState().then((next) => {
      if (current) setState(next);
    });
    return () => {
      current = false;
    };
  }, []);

  const retry = useCallback(async () => {
    setState("checking");
    setState(await fetchState());
  }, []);

  const Icon = icons[state];
  return (
    <section className={styles.card} data-state={state} aria-label="Service status">
      <p className={styles.message} role="status">
        <Icon size={20} aria-hidden />
        {messages[state]}
      </p>
      {state === "unavailable" && (
        <button type="button" className={styles.retry} onClick={retry}>
          Try again
        </button>
      )}
    </section>
  );
}
