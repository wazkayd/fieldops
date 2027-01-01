import { colors, fontSize, minTouchTarget, radius, spacing } from "@fieldops/design-tokens";
import { CircleCheck, LoaderCircle, TriangleAlert } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { isServerReady } from "./api";
import { fonts } from "./fonts";

type State = "checking" | "ready" | "unavailable";

const appearance = {
  checking: {
    message: "Checking the FieldOps server…",
    icon: LoaderCircle,
    background: colors.surface,
    color: colors.text,
  },
  ready: {
    message: "Server and database are running",
    icon: CircleCheck,
    background: colors.softGreen,
    color: colors.primary,
  },
  unavailable: {
    message: "The FieldOps server cannot be reached",
    icon: TriangleAlert,
    background: colors.attention,
    color: colors.onAttention,
  },
};

export function ServerStatus() {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    let current = true;
    void isServerReady().then((ready) => {
      if (current) setState(ready ? "ready" : "unavailable");
    });
    return () => {
      current = false;
    };
  }, []);

  async function retry() {
    setState("checking");
    setState((await isServerReady()) ? "ready" : "unavailable");
  }

  const { message, icon: Icon, background, color } = appearance[state];
  return (
    <View style={[styles.card, { backgroundColor: background }]}>
      <View style={styles.row} accessible accessibilityLiveRegion="polite">
        <Icon size={22} color={color} />
        <Text style={[styles.message, { color }]}>{message}</Text>
      </View>
      {state === "unavailable" && (
        <Pressable
          accessibilityRole="button"
          onPress={retry}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  message: { flex: 1, fontFamily: fonts.semibold, fontSize: fontSize.body },
  button: {
    minHeight: minTouchTarget,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  buttonPressed: { backgroundColor: colors.primaryDark },
  buttonText: { color: colors.onPrimary, fontFamily: fonts.semibold, fontSize: fontSize.body },
});
