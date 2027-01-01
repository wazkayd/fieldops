import { colors, fontSize, minTouchTarget, radius, spacing } from "@fieldops/design-tokens";
import { HardHat } from "lucide-react-native";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { fonts } from "./fonts";

export function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.mark}>
        <HardHat size={24} color={colors.onPrimary} />
      </View>
      <Text style={styles.name}>FieldOps</Text>
    </View>
  );
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  pending?: boolean;
  secondary?: boolean;
}

export function Button({ label, onPress, pending = false, secondary = false }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: pending, busy: pending }}
      disabled={pending}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        pressed && (secondary ? styles.secondaryPressed : styles.pressed),
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>
        {pending ? "Please wait…" : label}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  error,
  ...input
}: { label: string; error?: string } & ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        style={[styles.input, error !== undefined && styles.inputInvalid]}
      />
      {error !== undefined && <Text style={styles.fieldError}>{error}</Text>}
    </View>
  );
}

export function Alert({ children }: { children: string }) {
  return (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.alert}>
      {children}
    </Text>
  );
}

export const text = StyleSheet.create({
  heading: { color: colors.text, fontFamily: fonts.bold, fontSize: fontSize.heading },
  intro: { color: colors.muted, fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 24 },
  note: { color: colors.muted, fontFamily: fonts.regular, fontSize: fontSize.caption },
});

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  mark: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  name: { color: colors.primary, fontFamily: fonts.bold, fontSize: fontSize.title },
  button: {
    minHeight: minTouchTarget + spacing.xs,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  pressed: { backgroundColor: colors.primaryDark },
  secondary: { backgroundColor: colors.surface },
  secondaryPressed: { backgroundColor: colors.softGreen },
  buttonText: { color: colors.onPrimary, fontFamily: fonts.semibold, fontSize: fontSize.body },
  secondaryText: { color: colors.primary },
  field: { gap: spacing.xs },
  label: { color: colors.text, fontFamily: fonts.semibold, fontSize: fontSize.body },
  input: {
    minHeight: minTouchTarget + spacing.xs,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.muted,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
  },
  inputInvalid: { borderWidth: 2, borderColor: colors.onAttention },
  fieldError: { color: colors.onAttention, fontFamily: fonts.semibold, fontSize: fontSize.caption },
  alert: {
    overflow: "hidden",
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.attention,
    color: colors.onAttention,
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
  },
});
