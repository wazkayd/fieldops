// Imported one weight at a time: the package's main entry would bundle all 18 font files.
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { colors, spacing } from "@fieldops/design-tokens";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { HomeScreen } from "./src/HomeScreen";
import { SignInScreen } from "./src/SignInScreen";
import { readSavedSession, refreshSession, type Session } from "./src/session";

type State =
  | { status: "opening" }
  | { status: "signed-out"; notice: string | null }
  | { status: "signed-in"; session: Session };

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [state, setState] = useState<State>({ status: "opening" });

  useEffect(() => {
    async function open() {
      const saved = await readSavedSession();
      if (!saved) {
        setState({ status: "signed-out", notice: null });
        return;
      }
      // Open straight away with what the phone knows, then check with the server.
      setState({ status: "signed-in", session: saved });
      const fresh = await refreshSession(saved);
      setState((current) => {
        // They may have signed out, or in as someone else, while the server was answering.
        if (current.status !== "signed-in" || current.session.token !== saved.token) return current;
        return fresh
          ? { status: "signed-in", session: fresh }
          : { status: "signed-out", notice: "Your sign-in has ended. Please sign in again." };
      });
    }
    void open();
  }, []);

  // If the font cannot load, carry on with the phone's own font.
  if ((!fontsLoaded && !fontError) || state.status === "opening") return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.screen}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {state.status === "signed-in" ? (
              <HomeScreen
                session={state.session}
                onSignedOut={() => setState({ status: "signed-out", notice: null })}
              />
            ) : (
              <SignInScreen
                notice={state.notice}
                onSignedIn={(session) => setState({ status: "signed-in", session })}
              />
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: { gap: spacing.lg, padding: spacing.xl },
});
