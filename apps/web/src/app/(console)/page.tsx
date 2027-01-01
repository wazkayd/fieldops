import type { Role } from "@fieldops/api-types";
import { ServiceStatus } from "@/components/ServiceStatus";
import { LoadProblem, PageHeader } from "@/components/ui/Page";
import { loadCurrentUser } from "@/lib/server/api";

const intros: Record<Role, string> = {
  technician: "Your work is in the FieldOps phone app. Here you can manage your account.",
  dispatcher: "Jobs and scheduling are being built next.",
  administrator: "Manage the team here. Jobs and scheduling are being built next.",
};

export const instant = false;

export default async function HomePage() {
  const user = await loadCurrentUser();
  if (!user.ok) return <LoadProblem reason={user.reason} />;
  return (
    <>
      <PageHeader title={`Welcome, ${user.data.name}`} intro={intros[user.data.role]} />
      <ServiceStatus />
    </>
  );
}
