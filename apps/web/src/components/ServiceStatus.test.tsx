import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { ServiceStatus } from "./ServiceStatus";

afterEach(() => vi.unstubAllGlobals());

it("says when the server and database are running", async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  render(<ServiceStatus />);
  expect(screen.getByRole("status")).toHaveTextContent("Checking");
  expect(await screen.findByText("Server and database are running")).toBeInTheDocument();
  expect(fetchMock.mock.calls[0][0]).toBe("/api/health/ready");
});

it("explains a failure and recovers on retry", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(new TypeError("network"))
      .mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 })),
  );
  const user = userEvent.setup();
  render(<ServiceStatus />);
  await user.click(await screen.findByRole("button", { name: "Try again" }));
  // A 503 (database down) is still a failure.
  await user.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Server and database are running")).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
