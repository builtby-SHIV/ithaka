"use client";

import { useActionState } from "react";
import { adminLogin } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(adminLogin, undefined);
  const input = "w-full rounded border p-2";

  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="username" placeholder="Username" required autoComplete="username" defaultValue={state?.username} className={input} />
      <input name="password" type="password" placeholder="Password" required autoComplete="current-password" className={input} />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button disabled={pending} className="rounded bg-black p-2 font-medium text-white disabled:opacity-50">
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
