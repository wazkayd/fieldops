import { fireEvent, render, screen } from "@testing-library/react-native";
import { isServerReady } from "./api";
import { ServerStatus } from "./ServerStatus";

jest.mock("./api", () => ({ isServerReady: jest.fn() }));
const ready = jest.mocked(isServerReady);

it("says when the server is running", async () => {
  ready.mockResolvedValueOnce(true);
  await render(<ServerStatus />);
  expect(await screen.findByText("Server and database are running")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

it("explains a failure and recovers on retry", async () => {
  ready.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  await render(<ServerStatus />);
  await fireEvent.press(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Server and database are running")).toBeTruthy();
});
