import type { User } from "@fieldops/api-types";
import type { Metadata } from "next";
import Link from "next/link";
import { LoadProblem, PageHeader, Panel } from "@/components/ui/Page";
import table from "@/components/ui/Table.module.css";
import ui from "@/components/ui/ui.module.css";
import { roleLabels } from "@/lib/labels";
import { load } from "@/lib/server/api";

export const metadata: Metadata = { title: "Team" };

export const instant = false;

export default async function TeamPage() {
  const users = await load<User[]>("/users");
  if (!users.ok) return <LoadProblem reason={users.reason} />;
  return (
    <>
      <PageHeader
        title="Team"
        intro="Everyone who can sign in to FieldOps."
        action={
          <Link href="/team/new" className={ui.button}>
            Add a person
          </Link>
        }
      />
      <Panel>
        <table className={table.table}>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {users.data.map((user) => (
              <tr key={user.id}>
                <td data-label="Name">
                  <Link href={`/team/${user.id}`}>{user.name}</Link>
                </td>
                <td data-label="Email">{user.email}</td>
                <td data-label="Role">{roleLabels[user.role]}</td>
                <td data-label="Status">
                  <span className={user.is_active ? ui.badge : `${ui.badge} ${ui.badgeAttention}`}>
                    {user.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
