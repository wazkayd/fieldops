import type { AuditEvent, Role } from "@fieldops/api-types";

export const roleLabels: Record<Role, string> = {
  technician: "Technician",
  dispatcher: "Dispatcher",
  administrator: "Administrator",
};

const actionLabels: Record<string, string> = {
  "user.created": "Account created",
  "user.updated": "Account changed",
  "user.password_reset": "Password reset by an administrator",
  "user.password_changed": "Changed their own password",
};

const fieldLabels: Record<string, string> = { name: "Name", role: "Role", is_active: "Status" };

function valueLabel(field: string, value: unknown): string {
  if (field === "is_active") return value ? "Active" : "Inactive";
  if (field === "role" && typeof value === "string" && value in roleLabels) {
    return roleLabels[value as Role];
  }
  return String(value);
}

export function describeAction(event: AuditEvent): string {
  return actionLabels[event.action] ?? event.action;
}

/** What changed, one line each: "Role: Technician → Dispatcher". */
export function describeChanges(event: AuditEvent): string[] {
  if (event.action !== "user.updated") return [];
  return Object.entries(event.details).map(([field, change]) => {
    const { from, to } = change as { from: unknown; to: unknown };
    return `${fieldLabels[field] ?? field}: ${valueLabel(field, from)} → ${valueLabel(field, to)}`;
  });
}
