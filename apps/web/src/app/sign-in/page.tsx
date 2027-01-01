import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { SignInForm } from "@/components/account/SignInForm";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className={styles.main}>
      <div className={styles.brand}>
        <Logo />
      </div>
      <div className={styles.card}>
        <h1 className={styles.heading}>Sign in</h1>
        <SignInForm />
      </div>
      <p className={styles.note}>
        FieldOps is a portfolio project. People, jobs and places are fictional.
      </p>
    </main>
  );
}
