import { describe, expect, it } from "vitest";
import { colors, cssVariables } from "./index";

type Color = keyof typeof colors;

function luminance(hex: string) {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Color, b: Color) {
  const [light, dark] = [luminance(colors[a]), luminance(colors[b])].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe("colours", () => {
  // 4.5:1 is the WCAG AA minimum for normal text.
  it.each<[Color, Color]>([
    ["text", "background"],
    ["text", "surface"],
    ["muted", "background"],
    ["muted", "surface"],
    ["primary", "surface"],
    ["primary", "background"],
    ["primary", "softGreen"],
    ["onPrimary", "primary"],
    ["onPrimary", "primaryDark"],
    ["onAssigned", "assigned"],
    ["onPending", "pending"],
    ["onAttention", "attention"],
  ])("%s is readable on %s", (foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});

it("exposes tokens as CSS variables", () => {
  expect(cssVariables()).toMatchObject({
    "--color-primary-dark": "#084735",
    "--space-lg": "16px",
    "--text-body": "1rem",
  });
});
