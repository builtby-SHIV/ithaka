"use client";

import { useActionState, useState } from "react";
import { login, signup } from "./actions";

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState(login, undefined);
  const [signupState, signupAction, signupPending] = useActionState(signup, undefined);

  const isSignup = mode === "signup";
  const state = isSignup ? signupState : loginState;
  const pending = isSignup ? signupPending : loginPending;

  const input = "w-full rounded border p-2";

  return (
    <div className="flex flex-col gap-4">
      <form action={isSignup ? signupAction : loginAction} className="flex flex-col gap-3" key={mode}>
        {isSignup && <input name="name" defaultValue={state?.name} placeholder="Full name" required className={input} autoComplete="name" />}
        <input name="email" type="email" defaultValue={state?.email} placeholder="Email" required className={input} autoComplete="email" />
        <input
          name="password"
          type="password"
          placeholder="Password"
          required
          minLength={isSignup ? 8 : undefined}
          className={input}
          autoComplete={isSignup ? "new-password" : "current-password"}
        />
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button disabled={pending} className="rounded bg-black p-2 font-medium text-white disabled:opacity-50">
          {pending ? "Please wait..." : isSignup ? "Create account" : "Log in"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => setMode(isSignup ? "login" : "signup")}
        className="text-sm text-gray-600 underline"
      >
        {isSignup ? "Already have an account? Log in" : "New here? Create an account"}
      </button>
    </div>
  );
}
