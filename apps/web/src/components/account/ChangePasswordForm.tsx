"use client";

import { useState } from "react";
import { FormError, FormSuccess, SubmitButton, TextField } from "@/components/ui/Form";
import ui from "@/components/ui/ui.module.css";
import { send } from "@/lib/api-client";
import { useForm } from "@/lib/use-form";

export function ChangePasswordForm() {
  const [done, setDone] = useState<string | null>(null);
  const form = useForm(async (values, element) => {
    setDone(null);
    await send("POST", "/auth/change-password", values);
    element.reset();
    setDone("Your password is changed. Any other device you were signed in on is now signed out.");
  });
  return (
    <form className={ui.form} method="post" onSubmit={form.onSubmit}>
      <FormError>{form.error}</FormError>
      <FormSuccess>{done}</FormSuccess>
      <TextField
        label="Current password"
        name="current_password"
        type="password"
        autoComplete="current-password"
        required
        error={form.fields.current_password}
      />
      <TextField
        label="New password"
        name="new_password"
        type="password"
        autoComplete="new-password"
        hint="At least 12 characters."
        required
        error={form.fields.new_password}
      />
      <SubmitButton pending={form.pending}>Change password</SubmitButton>
    </form>
  );
}
