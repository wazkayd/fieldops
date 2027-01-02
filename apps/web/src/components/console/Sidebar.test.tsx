import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Sidebar } from "./Sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/team/123" }));

const names = () => screen.getAllByRole("link").map((link) => link.textContent);

it("shows team management to administrators only", () => {
  const { unmount } = render(<Sidebar name="Admin" role="administrator" />);
  expect(names()).toEqual(["Home", "Team", "Change history", "My account"]);
  expect(screen.getByRole("link", { name: "Team" })).toHaveAttribute("aria-current", "page");
  unmount();
  render(<Sidebar name="Ngozi" role="dispatcher" />);
  expect(names()).toEqual(["Home", "My account"]);
});
