import { expect, it } from "vitest";
import { describeAction, describeChanges } from "./labels";

const event = {
  id: 1,
  occurred_at: "2027-01-02T10:00:00Z",
  actor_name: "Admin",
  subject_label: "Tunde",
};

it("describes what an administrator changed in words", () => {
  const changed = {
    ...event,
    action: "user.updated",
    details: { role: { from: "technician", to: "dispatcher" }, is_active: { from: true, to: false } },
  };
  expect(describeAction(changed)).toBe("Account changed");
  expect(describeChanges(changed)).toEqual(["Role: Technician → Dispatcher", "Status: Active → Inactive"]);
});

it("still shows an action it does not know", () => {
  const unknown = { ...event, action: "job.created", details: {} };
  expect(describeAction(unknown)).toBe("job.created");
  expect(describeChanges(unknown)).toEqual([]);
});
