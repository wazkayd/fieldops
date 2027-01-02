"use client";

import type { User } from "@fieldops/api-types";
import { useRouter } from "next/navigation";
import { FormError, SelectField, SubmitButton, TextField } from "@/components/ui/Form";
import ui from "@/components/ui/ui.module.css";
import { send } from "@/lib/api-client";
import { roleLabels } from "@/lib/labels";
import { useForm } from "@/lib/use-form";

export function AddPersonForm() {
  const router = useRouter();
  const form = useForm(async (values) => {
    await send<User>("POST", "/users", values);
    router.push("/team");
    router.refresh();
  });
  return (
    <form className={ui.form} method="post" onSubmit={form.onSubmit}>
      <FormError>{form.error}</FormError>
      <TextField label="Name" name="name" autoComplete="off" required error={form.fields.name} />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="off"
        required
        error={form.fields.email}
      />
      <SelectField label="Role" name="role" options={roleLabels} error={form.fields.role} />
      <TextField
        label="First password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 12 characters. Ask them to change it under My account."
        required
        error={form.fields.password}
      />
      <SubmitButton pending={form.pending}>Create account</SubmitButton>
    </form>
  );
}
