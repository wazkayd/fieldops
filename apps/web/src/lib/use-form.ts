"use client";

import { useState, type FormEvent } from "react";
import { RequestError } from "./api-client";

/** Sending, success and error states shared by every form. */
export function useForm(submit: (values: Record<string, string>, form: HTMLFormElement) => Promise<void>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return; // a second press before the button is disabled
    const form = event.currentTarget;
    const values = Object.fromEntries(
      [...new FormData(form)].map(([name, value]) => [name, String(value)]),
    );
    setPending(true);
    setError(null);
    setFields({});
    try {
      await submit(values, form);
    } catch (failure) {
      const known = failure instanceof RequestError;
      setError(known ? failure.message : "Something went wrong. Please try again.");
      setFields(known ? failure.fields : {});
    } finally {
      setPending(false);
    }
  }

  return { pending, error, fields, onSubmit };
}
