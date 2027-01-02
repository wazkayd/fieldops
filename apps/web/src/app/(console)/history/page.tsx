import type { AuditPage } from "@fieldops/api-types";
import type { Metadata } from "next";
import Link from "next/link";
import { LoadProblem, PageHeader, Panel } from "@/components/ui/Page";
import table from "@/components/ui/Table.module.css";
import ui from "@/components/ui/ui.module.css";
import { describeAction, describeChanges } from "@/lib/labels";
import { load } from "@/lib/server/api";

export const metadata: Metadata = { title: "Change history" };

// The team is in Nigeria, wherever the server happens to run.
const dateTime = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});

interface Props {
  searchParams: Promise<{ before?: string | string[] }>;
}

export const instant = false;

export default async function HistoryPage({ searchParams }: Props) {
  const { before } = await searchParams;
  const older = typeof before === "string" && /^\d{1,15}$/.test(before) && Number(before) > 0;
  const page = await load<AuditPage>(`/audit-events${older ? `?before=${before}` : ""}`);
  if (!page.ok) return <LoadProblem reason={page.reason} />;
  const { items, next_before: next } = page.data;
  return (
    <>
      <PageHeader title="Change history" intro="Who changed what, newest first. Times are in Lagos." />
      <Panel>
        {items.length === 0 ? (
          <p>No changes have been recorded yet.</p>
        ) : (
          <table className={table.table}>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Who</th>
                <th scope="col">What</th>
                <th scope="col">Account</th>
              </tr>
            </thead>
            <tbody>
              {items.map((event) => (
                <tr key={event.id}>
                  <td data-label="When">{dateTime.format(new Date(event.occurred_at))}</td>
                  <td data-label="Who">{event.actor_name}</td>
                  <td data-label="What">
                    <div>
                      {describeAction(event)}
                      {describeChanges(event).map((change) => (
                        <div key={change} className={ui.hint}>
                          {change}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td data-label="Account">{event.subject_label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {next !== null && (
          <Link href={`/history?before=${next}`} className={`${ui.button} ${ui.secondary}`}>
            Older changes
          </Link>
        )}
      </Panel>
    </>
  );
}
