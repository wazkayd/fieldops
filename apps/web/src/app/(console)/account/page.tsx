import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";
import { LoadProblem, PageHeader, Panel } from "@/components/ui/Page";
import { roleLabels } from "@/lib/labels";
import { loadCurrentUser } from "@/lib/server/api";

export const metadata: Metadata = { title: "My account" };

export const instant = false;

export default async function AccountPage() {
  const user = await loadCurrentUser();
  if (!user.ok) return <LoadProblem reason={user.reason} />;
  return (
    <>
      <PageHeader title="My account" intro={`${user.data.email} · ${roleLabels[user.data.role]}`} />
      <Panel title="Change password">
        <ChangePasswordForm />
      </Panel>
    </>
  );
}
