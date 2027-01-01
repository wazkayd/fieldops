import { useState } from "react";
import { Text } from "react-native";
import { RequestError } from "./api";
import { signIn, type Session } from "./session";
import { Alert, Brand, Button, Field, text } from "./ui";

interface Props {
  /** Why the person is seeing this screen again, if they were signed in before. */
  notice: string | null;
  onSignedIn: (session: Session) => void;
}

export function SignInScreen({ notice, onSignedIn }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(notice);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function submit() {
    if (pending) return;
    const missing: Record<string, string> = {};
    if (!email.trim()) missing.email = "Enter your email.";
    if (!password) missing.password = "Enter your password.";
    setFields(missing);
    setError(null);
    if (Object.keys(missing).length > 0) return;

    setPending(true);
    try {
      onSignedIn(await signIn(email, password));
    } catch (failure) {
      const known = failure instanceof RequestError;
      setError(known ? failure.message : "Could not sign in on this phone. Please try again.");
      setFields(known ? failure.fields : {});
      setPending(false);
    }
  }

  return (
    <>
      <Brand />
      <Text style={text.heading} accessibilityRole="header">
        Sign in
      </Text>
      {error && <Alert>{error}</Alert>}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={fields.email}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        keyboardType="email-address"
        inputMode="email"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={fields.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button label="Sign in" onPress={submit} pending={pending} />
      <Text style={text.note}>
        FieldOps is a portfolio project. People, jobs and places are fictional.
      </Text>
    </>
  );
}
