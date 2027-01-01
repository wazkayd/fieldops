import { isServerReady, resolveApiUrl } from "./api";

describe("resolveApiUrl", () => {
  it("prefers the configured address", () => {
    expect(resolveApiUrl("https://api.fieldops.test/", "192.168.1.5:8081")).toBe(
      "https://api.fieldops.test",
    );
  });

  it("uses the development computer when nothing is configured", () => {
    expect(resolveApiUrl(undefined, "192.168.1.5:8081")).toBe("http://192.168.1.5:8000");
  });

  it("has no address when neither is known", () => {
    expect(resolveApiUrl(undefined, undefined)).toBeNull();
  });
});

it("is not ready without an address", async () => {
  await expect(isServerReady(null)).resolves.toBe(false);
});
