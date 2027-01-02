import type { Metadata } from "next";
import { AddPersonForm } from "@/components/team/AddPersonForm";
import { LoadProblem, PageHeader, Panel } from "@/components/ui/Page";
import { loadCurrentUser } from "@/lib/server/api";

export const metadata: Metadata = { title: "Add a person" };

export const instant = false;

export default async function AddPersonPage() {
  const user = await loadCurrentUser();
  if (!user.ok) return <LoadProblem reason={user.reason} />;
  if (user.data.role !== "administrator") return <LoadProblem reason="forbidden" />;
  return (
    <>
      <PageHeader title="Add a person" intro="They can sign in as soon as the account is created." />
      <Panel>
        <AddPersonForm />
      </Panel>
    </>
  );
}
