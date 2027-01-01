/** The one place FieldOps colours and sizes are defined. Values follow the design spec, section 3. */

export const colors = {
  primary: "#0B5D46",
  primaryDark: "#084735",
  /** Highlights and icons only: too light for small text on white. */
  secondary: "#2F9B68",
  softGreen: "#E8F3ED",
  background: "#F6F8F5",
  surface: "#FFFFFF",
  text: "#17231E",
  /** For white and page backgrounds: slightly too light on softGreen. */
  muted: "#68756E",
  border: "#E1E8E2",
  onPrimary: "#FFFFFF",
  // Status backgrounds, each with the text colour that stays readable on it.
  assigned: "#DCEBFA",
  onAssigned: "#1D4E82",
  pending: "#FFF0CC",
  onPending: "#76500D",
  attention: "#FCE7E5",
  onAttention: "#A22B27",
} as const;

/** 4-pixel spacing scale. */
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const fontSize = { caption: 13, body: 16, title: 20, heading: 28 } as const;

/** Smallest comfortable touch target, in points. */
export const minTouchTarget = 44;

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** The same tokens as CSS variables: `--color-primary`, `--space-lg`, `--radius-md`, `--text-body`. */
export function cssVariables(): Record<`--${string}`, string> {
  const groups = [
    ["color", colors, ""],
    ["space", spacing, "px"],
    ["radius", radius, "px"],
  ] as const;
  const variables: Record<`--${string}`, string> = {};
  for (const [prefix, values, unit] of groups) {
    for (const [name, value] of Object.entries(values)) {
      variables[`--${prefix}-${kebab(name)}`] = `${value}${unit}`;
    }
  }
  // rem, so text follows the reader's browser text-size setting.
  for (const [name, value] of Object.entries(fontSize)) {
    variables[`--text-${kebab(name)}`] = `${value / 16}rem`;
  }
  return variables;
}
