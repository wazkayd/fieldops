import type { ComponentProps, ReactNode } from "react";
import styles from "./ui.module.css";

interface FieldProps {
  label: string;
  name: string;
  hint?: string;
  error?: string;
}

function Field({ label, name, hint, error, children }: FieldProps & { children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={name}>
        {label}
      </label>
      {children}
      {hint && (
        <span id={`${name}-hint`} className={styles.hint}>
          {hint}
        </span>
      )}
      {error && (
        <span id={`${name}-error`} className={styles.fieldError}>
          {error}
        </span>
      )}
    </div>
  );
}

function describedBy({ name, hint, error }: FieldProps) {
  return [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
}

export function TextField({ label, hint, error, ...input }: FieldProps & ComponentProps<"input">) {
  const field = { label, hint, error, name: input.name };
  return (
    <Field {...field}>
      <input
        {...input}
        id={input.name}
        className={styles.input}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(field)}
      />
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  options,
  ...select
}: FieldProps & ComponentProps<"select"> & { options: Record<string, string> }) {
  const field = { label, hint, error, name: select.name };
  return (
    <Field {...field}>
      <select
        {...select}
        id={select.name}
        className={styles.input}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(field)}
      >
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button type="submit" className={styles.button} disabled={pending}>
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function FormError({ children }: { children: string | null }) {
  return children ? (
    <p role="alert" className={`${styles.notice} ${styles.problem}`}>
      {children}
    </p>
  ) : null;
}

export function FormSuccess({ children }: { children: string | null }) {
  return (
    <div role="status">{children && <p className={styles.notice}>{children}</p>}</div>
  );
}
