import type { ReactNode } from "react";
import type { Loaded } from "@/lib/server/api";
import styles from "./ui.module.css";

export function PageHeader({ title, intro, action }: { title: string; intro?: string; action?: ReactNode }) {
  return (
    <header className={styles.header}>
      <div>
        <h1 className={styles.heading}>{title}</h1>
        {intro && <p className={styles.intro}>{intro}</p>}
      </div>
      {action}
    </header>
  );
}

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={styles.panel}>
      {title && <h2 className={styles.panelTitle}>{title}</h2>}
      {children}
    </section>
  );
}

type Reason = Extract<Loaded<unknown>, { ok: false }>["reason"];

export function LoadProblem({ reason }: { reason: Reason }) {
  return reason === "forbidden" ? (
    <PageHeader title="You do not have access to this page" intro="It is for administrators." />
  ) : (
    <PageHeader
      title="This page cannot be shown right now"
      intro="The FieldOps server is not answering. Please refresh the page in a moment."
    />
  );
}
