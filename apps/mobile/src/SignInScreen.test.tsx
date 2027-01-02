import { fireEvent, render, screen } from "@testing-library/react-native";
import { RequestError } from "./api";
import { SignInScreen } from "./SignInScreen";
import { signIn } from "./session";

jest.mock("./session", () => ({ signIn: jest.fn() }));
const signInMock = jest.mocked(signIn);

beforeEach(() => signInMock.mockReset());

async function fillAndSubmit() {
  await fireEvent.changeText(screen.getByLabelText("Email"), "tunde@fieldops.test");
  await fireEvent.changeText(screen.getByLabelText("Password"), "a long password");
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
}

it("signs in", async () => {
  const session = { token: "t", user: {} } as Awaited<ReturnType<typeof signIn>>;
  signInMock.mockResolvedValueOnce(session);
  const onSignedIn = jest.fn();
  await render(<SignInScreen notice={null} onSignedIn={onSignedIn} />);
  await fillAndSubmit();
  expect(signInMock).toHaveBeenCalledWith("tunde@fieldops.test", "a long password");
  expect(onSignedIn).toHaveBeenCalledWith(session);
});

it("explains a failure and allows another try", async () => {
  signInMock.mockRejectedValueOnce(
    new RequestError("The email or password is not correct.", 401),
  );
  await render(<SignInScreen notice={null} onSignedIn={jest.fn()} />);
  await fillAndSubmit();
  expect(await screen.findByText("The email or password is not correct.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
});

it("asks for what is missing without calling the server", async () => {
  await render(<SignInScreen notice={null} onSignedIn={jest.fn()} />);
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  expect(screen.getByText("Enter your email.")).toBeTruthy();
  expect(signInMock).not.toHaveBeenCalled();
});
