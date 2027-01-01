import { colors, fontSize, radius, spacing } from "@fieldops/design-tokens";
import { CircleCheck, LoaderCircle, TriangleAlert } from "lucide-react-native";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { isServerReady } from "./api";
import { fonts } from "./fonts";
import { Button } from "./ui";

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
      {state === "unavailable" && <Button label="Try again" onPress={retry} />}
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
});
