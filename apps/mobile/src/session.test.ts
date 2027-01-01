import type { User } from "@fieldops/api-types";
import * as SecureStore from "expo-secure-store";
import { RequestError, request } from "./api";
import { readSavedSession, refreshSession, signIn, signOut } from "./session";

jest.mock("./api", () => ({
  ...jest.requireActual<typeof import("./api")>("./api"),
  request: jest.fn(),
}));
jest.mock("expo-secure-store", () => {
  const values = new Map<string, string>();
  return {
    setItemAsync: async (key: string, value: string) => void values.set(key, value),
    getItemAsync: async (key: string) => values.get(key) ?? null,
    deleteItemAsync: async (key: string) => void values.delete(key),
  };
});

const requestMock = jest.mocked(request);
const user: User = {
  id: "1",
  name: "Tunde Salako",
  email: "tunde@fieldops.test",
  role: "technician",
  is_active: true,
  created_at: "2027-01-02T10:00:00Z",
};
const session = { token: "secret", user };

beforeEach(async () => {
  requestMock.mockReset();
  await SecureStore.setItemAsync("fieldops.session", JSON.stringify(session));
});

it("keeps the session on the phone after signing in", async () => {
  await SecureStore.deleteItemAsync("fieldops.session");
  requestMock.mockResolvedValueOnce({ ...session, expires_at: "2027-02-01T10:00:00Z" });
  await signIn("tunde@fieldops.test", "a long password");
  await expect(readSavedSession()).resolves.toEqual(session);
});

it("stays signed in without signal", async () => {
  requestMock.mockRejectedValueOnce(new RequestError("No signal", null));
  await expect(refreshSession(session)).resolves.toEqual(session);
  await expect(readSavedSession()).resolves.toEqual(session);
});

it("stays signed in when the server has a fault", async () => {
  requestMock.mockRejectedValueOnce(new RequestError("Broken", 500));
  await expect(refreshSession(session)).resolves.toEqual(session);
});

it("forgets a session the server has ended", async () => {
  requestMock.mockRejectedValueOnce(new RequestError("Please sign in.", 401));
  await expect(refreshSession(session)).resolves.toBeNull();
  await expect(readSavedSession()).resolves.toBeNull();
});

it("signs out of the phone even without signal", async () => {
  requestMock.mockRejectedValueOnce(new RequestError("No signal", null));
  await signOut(session);
  await expect(readSavedSession()).resolves.toBeNull();
});
