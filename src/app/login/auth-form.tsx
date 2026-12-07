"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { login, signup } from "./actions";

export function AuthForm({ initialMode = "login" }: { initialMode?: "login" | "signup" }) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [loginState, loginAction, loginPending] = useActionState(login, undefined);
  const [signupState, signupAction, signupPending] = useActionState(signup, undefined);

  const isSignup = mode === "signup";
  const state = isSignup ? signupState : loginState;
  const pending = isSignup ? signupPending : loginPending;

  return (
    <div className="flex flex-col gap-4">
      <form action={isSignup ? signupAction : loginAction} className="flex flex-col gap-4" key={mode}>
        {isSignup && (
          <Field>
            <Label htmlFor="name">Full name</Label>
            <Input id="name" name="name" defaultValue={state?.name} required autoComplete="name" />
          </Field>
        )}
        <Field>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={state?.email} required autoComplete="email" />
        </Field>
        <Field>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={isSignup ? 8 : undefined}
            autoComplete={isSignup ? "new-password" : "current-password"}
            aria-describedby={isSignup ? "password-hint" : undefined}
          />
          {isSignup && (
            <p id="password-hint" className="text-[0.8125rem] text-ink-faint">
              At least 8 characters.
            </p>
          )}
        </Field>
        {state?.error && <Alert variant="error">{state.error}</Alert>}
        <Button type="submit" loading={pending} className="w-full">
          {pending ? (isSignup ? "Creating account…" : "Logging in…") : isSignup ? "Create account" : "Log in"}
        </Button>
      </form>

      <p className="text-center text-[0.875rem] text-ink-muted">
        {isSignup ? "Already have an account?" : "New to Ithaka?"}{" "}
        <Button
          variant="link"
          type="button"
          onClick={() => setMode(isSignup ? "login" : "signup")}
          className="text-[0.875rem] text-ink"
        >
          {isSignup ? "Log in" : "Create an account"}
        </Button>
      </p>
    </div>
  );
}
