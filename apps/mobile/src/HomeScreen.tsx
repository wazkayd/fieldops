import type { Role } from "@fieldops/api-types";
import { useState } from "react";
import { Text } from "react-native";
import { ServerStatus } from "./ServerStatus";
import { signOut, type Session } from "./session";
import { Brand, Button, text } from "./ui";

const intros: Record<Role, string> = {
  technician: "Your jobs will appear here. They are being built next.",
  dispatcher: "This app is for technicians. Dispatchers work in the FieldOps website.",
  administrator: "This app is for technicians. Administrators work in the FieldOps website.",
};

export function HomeScreen({ session, onSignedOut }: { session: Session; onSignedOut: () => void }) {
  const [pending, setPending] = useState(false);

  async function leave() {
    setPending(true);
    await signOut(session);
    onSignedOut();
  }

  return (
    <>
      <Brand />
      <Text style={text.heading} accessibilityRole="header">
        {`Hello, ${session.user.name}`}
      </Text>
      <Text style={text.intro}>{intros[session.user.role]}</Text>
      <ServerStatus />
      <Button label="Sign out" onPress={leave} pending={pending} secondary />
    </>
  );
}
