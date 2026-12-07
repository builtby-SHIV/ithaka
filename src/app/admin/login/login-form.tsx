"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { adminLogin } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(adminLogin, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field>
        <Label htmlFor="username">Username</Label>
        <Input id="username" name="username" required autoComplete="username" defaultValue={state?.username} />
      </Field>
      <Field>
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </Field>
      {state?.error && <Alert variant="error">{state.error}</Alert>}
      <Button type="submit" loading={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
