"use client";

import type { User } from "@fieldops/api-types";
import { FormError, SubmitButton, TextField } from "@/components/ui/Form";
import ui from "@/components/ui/ui.module.css";
import { send } from "@/lib/api-client";
import { openFresh } from "@/lib/navigate";
import { useForm } from "@/lib/use-form";

export function SignInForm() {
  const form = useForm(async ({ email, password }) => {
    await send<User>("POST", "/auth/sign-in", { email, password });
    openFresh("/");
  });
  return (
    // `post` keeps the password out of the address bar if the page's script has not loaded yet.
    <form className={ui.form} method="post" onSubmit={form.onSubmit}>
      <FormError>{form.error}</FormError>
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        required
        error={form.fields.email}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={form.fields.password}
      />
      <SubmitButton pending={form.pending}>Sign in</SubmitButton>
    </form>
  );
}
