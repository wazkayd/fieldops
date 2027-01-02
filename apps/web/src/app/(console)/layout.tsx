import { Suspense, type ReactNode } from "react";
import { Sidebar } from "@/components/console/Sidebar";
import { LoadProblem } from "@/components/ui/Page";
import { loadCurrentUser } from "@/lib/server/api";
import styles from "./layout.module.css";

// Waits for the access check, so it cannot be prepared before someone asks for it.
export const instant = false;

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className={styles.standalone}>Opening FieldOps…</p>}>
      <Console>{children}</Console>
    </Suspense>
  );
}

async function Console({ children }: { children: ReactNode }) {
  const user = await loadCurrentUser();
  if (!user.ok) {
    return (
      <main className={styles.standalone}>
        <LoadProblem reason={user.reason} />
      </main>
    );
  }
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <Sidebar name={user.data.name} role={user.data.role} />
      <main id="main" className={styles.main}>
        {children}
      </main>
    </div>
  );
}
