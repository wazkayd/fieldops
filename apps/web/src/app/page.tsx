import { Logo } from "@/components/Logo";
import { ServiceStatus } from "@/components/ServiceStatus";
import styles from "./page.module.css";

export default function Home() {
  return (
    <>
      <header className={styles.header}>
        <Logo />
      </header>
      <main className={styles.main}>
        <h1 className={styles.heading}>Dispatcher console</h1>
        <p className={styles.intro}>
          Assign field jobs, follow their progress and review the results. Sign-in and jobs are
          being built next.
        </p>
        <ServiceStatus />
        <p className={styles.note}>
          FieldOps is a portfolio project. People, jobs and places are fictional.
        </p>
      </main>
    </>
  );
}
