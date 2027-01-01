"use client";

import type { User } from "@fieldops/api-types";
import { useState } from "react";
import { FormError, FormSuccess, SubmitButton, TextField } from "@/components/ui/Form";
import ui from "@/components/ui/ui.module.css";
import { send } from "@/lib/api-client";
import { useForm } from "@/lib/use-form";

export function ResetPasswordForm({ person }: { person: User }) {
  const [done, setDone] = useState<string | null>(null);
  const form = useForm(async (values, element) => {
    setDone(null);
    await send("POST", `/users/${person.id}/reset-password`, values);
    element.reset();
    setDone(`${person.name} has a new password and has been signed out everywhere.`);
  });
  return (
    <form className={ui.form} method="post" onSubmit={form.onSubmit}>
      <FormError>{form.error}</FormError>
      <FormSuccess>{done}</FormSuccess>
      <TextField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 12 characters. This signs them out everywhere."
        required
        error={form.fields.password}
      />
      <SubmitButton pending={form.pending}>Reset password</SubmitButton>
    </form>
  );
}
