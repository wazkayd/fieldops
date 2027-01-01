// Imported one weight at a time: the package's main entry would bundle all 18 font files.
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { colors, fontSize, radius, spacing } from "@fieldops/design-tokens";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { HardHat } from "lucide-react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ServerStatus } from "./src/ServerStatus";
import { fonts } from "./src/fonts";

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  // If the font cannot load, carry on with the phone's own font.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.brand}>
            <View style={styles.mark}>
              <HardHat size={24} color={colors.onPrimary} />
            </View>
            <Text style={styles.name}>FieldOps</Text>
          </View>
          <Text style={styles.heading} accessibilityRole="header">
            Technician app
          </Text>
          <Text style={styles.intro}>
            See your jobs, record the work and keep going without signal. Sign-in and jobs are being
            built next.
          </Text>
          <ServerStatus />
          <Text style={styles.note}>
            FieldOps is a portfolio project. People, jobs and places are fictional.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { gap: spacing.lg, padding: spacing.xl },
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
  heading: { color: colors.text, fontFamily: fonts.bold, fontSize: fontSize.heading },
  intro: { color: colors.muted, fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 24 },
  note: { color: colors.muted, fontFamily: fonts.regular, fontSize: fontSize.caption },
});
