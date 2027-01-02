import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { openFresh } from "@/lib/navigate";
import { SignInForm } from "./SignInForm";

vi.mock("@/lib/navigate", () => ({ openFresh: vi.fn() }));
const fetchMock = vi.fn();

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function signIn() {
  const user = userEvent.setup();
  render(<SignInForm />);
  await user.type(screen.getByLabelText("Email"), "ngozi@fieldops.test");
  await user.type(screen.getByLabelText("Password"), "a long password");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

it("opens the console after signing in", async () => {
  fetchMock.mockResolvedValue(Response.json({ name: "Ngozi" }));
  await signIn();
  expect(fetchMock).toHaveBeenCalledWith("/api/auth/sign-in", expect.objectContaining({ method: "POST" }));
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    email: "ngozi@fieldops.test",
    password: "a long password",
  });
  expect(openFresh).toHaveBeenCalledWith("/");
});

it("shows the server's explanation and keeps what was typed", async () => {
  fetchMock.mockResolvedValue(
    Response.json({ detail: "The email or password is not correct." }, { status: 401 }),
  );
  await signIn();
  expect(await screen.findByRole("alert")).toHaveTextContent("The email or password is not correct.");
  expect(screen.getByLabelText("Email")).toHaveValue("ngozi@fieldops.test");
  expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  expect(openFresh).not.toHaveBeenCalled();
});

it("explains when the server cannot be reached", async () => {
  fetchMock.mockRejectedValue(new TypeError("network"));
  await signIn();
  expect(await screen.findByRole("alert")).toHaveTextContent("could not reach the server");
});
