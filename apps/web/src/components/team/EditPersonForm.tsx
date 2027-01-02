"use client";

import type { User } from "@fieldops/api-types";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError, FormSuccess, SelectField, SubmitButton, TextField } from "@/components/ui/Form";
import ui from "@/components/ui/ui.module.css";
import { send } from "@/lib/api-client";
import { roleLabels } from "@/lib/labels";
import { useForm } from "@/lib/use-form";

export function EditPersonForm({ person, isMe }: { person: User; isMe: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState<string | null>(null);
  const form = useForm(async (values) => {
    setSaved(null);
    const isActive = isMe || values.status === "active";
    if (
      person.is_active &&
      !isActive &&
      !window.confirm(`Deactivate ${person.name}? They will be signed out and cannot sign in.`)
    ) {
      return;
    }
    await send<User>("PUT", `/users/${person.id}`, {
      name: values.name,
      role: isMe ? person.role : values.role,
      is_active: isActive,
    });
    setSaved("Saved.");
    router.refresh();
  });
  return (
    <form className={ui.form} method="post" onSubmit={form.onSubmit}>
      <FormError>{form.error}</FormError>
      <FormSuccess>{saved}</FormSuccess>
      <TextField label="Name" name="name" defaultValue={person.name} required error={form.fields.name} />
      {isMe ? (
        <p className={ui.intro}>Another administrator must change your role or deactivate you.</p>
      ) : (
        <>
          <SelectField
            label="Role"
            name="role"
            options={roleLabels}
            defaultValue={person.role}
            error={form.fields.role}
          />
          <SelectField
            label="Status"
            name="status"
            options={{ active: "Active", inactive: "Inactive: cannot sign in" }}
            defaultValue={person.is_active ? "active" : "inactive"}
          />
        </>
      )}
      <SubmitButton pending={form.pending}>Save changes</SubmitButton>
    </form>
  );
}
