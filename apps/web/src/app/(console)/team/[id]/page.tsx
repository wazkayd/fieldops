import type { User } from "@fieldops/api-types";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditPersonForm } from "@/components/team/EditPersonForm";
import { ResetPasswordForm } from "@/components/team/ResetPasswordForm";
import { LoadProblem, PageHeader, Panel } from "@/components/ui/Page";
import { load, loadCurrentUser } from "@/lib/server/api";

export const metadata: Metadata = { title: "Edit person" };

export const instant = false;

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [me, users] = await Promise.all([loadCurrentUser(), load<User[]>("/users")]);
  if (!me.ok) return <LoadProblem reason={me.reason} />;
  if (!users.ok) return <LoadProblem reason={users.reason} />;
  const person = users.data.find((user) => user.id === id);
  if (!person) notFound();
  const isMe = person.id === me.data.id;
  return (
    <>
      <PageHeader title={person.name} intro={person.email} />
      <Panel title="Details">
        <EditPersonForm person={person} isMe={isMe} />
      </Panel>
      {!isMe && (
        <Panel title="Reset password">
          <ResetPasswordForm person={person} />
        </Panel>
      )}
    </>
  );
}
