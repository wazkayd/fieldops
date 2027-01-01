import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EditPersonForm } from "./EditPersonForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
const fetchMock = vi.fn();
const person = {
  id: "1",
  name: "Tunde Salako",
  email: "tunde@fieldops.test",
  role: "technician" as const,
  is_active: true,
  created_at: "2027-01-02T10:00:00Z",
};

beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => Response.json(person));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

it("asks before deactivating someone", async () => {
  const user = userEvent.setup();
  const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
  vi.stubGlobal("confirm", confirm);
  render(<EditPersonForm person={person} isMe={false} />);
  await user.selectOptions(screen.getByLabelText("Status"), "inactive");
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(fetchMock).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Saved.")).toBeInTheDocument();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    name: "Tunde Salako",
    role: "technician",
    is_active: false,
  });
});

it("does not offer administrators their own role or status", () => {
  render(<EditPersonForm person={{ ...person, role: "administrator" }} isMe />);
  expect(screen.queryByLabelText("Role")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Status")).not.toBeInTheDocument();
});
