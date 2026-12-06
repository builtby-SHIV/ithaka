"use client";

import { useActionState, useState } from "react";
import { seedFromInput } from "./actions";
import { MAX_SEED_TEXT_CHARS, seedFormSchema } from "@/lib/admin/seed-form";

const PLACEHOLDER = `One startup per line, optional website in brackets, founders after a colon:
Composio (https://composio.dev): Karan Vaidya, Soham Ganatra
HydraDB (hydradb.com): Nishkarsh Srivastava

or JSON:
[{ "name": "Composio", "website": "https://composio.dev", "founders": ["Karan Vaidya", "Soham Ganatra"] }]`;

export function SeedForm() {
  const [state, action, pending] = useActionState(seedFromInput, undefined);
  const [clientError, setClientError] = useState<string>();

  function submit(formData: FormData) {
    const checked = seedFormSchema.safeParse(Object.fromEntries(formData));
    if (!checked.success) {
      setClientError(checked.error.issues[0].message);
      return;
    }
    setClientError(undefined);
    action(formData);
  }

  const error = clientError ?? state?.error;

  return (
    <form action={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium">
        JSON file
        <input type="file" name="file" accept=".json,application/json,.txt,text/plain" className="rounded border p-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Or paste JSON / text
        <textarea
          name="text"
          rows={8}
          maxLength={MAX_SEED_TEXT_CHARS}
          placeholder={PLACEHOLDER}
          className="rounded border p-2 font-mono text-sm"
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!clientError && state?.result && (
        <p className="text-sm text-green-700">
          Imported {state.result.startups} startups ({state.result.startupsAdded} new, {state.result.websitesAdded} websites
          added) and {state.result.founders} founders ({state.result.foundersAdded} new). {state.result.jobsQueued} jobs queued.
          Existing entries were left unchanged.
        </p>
      )}
      <button disabled={pending} className="self-start rounded bg-black px-4 py-2 font-medium text-white disabled:opacity-50">
        {pending ? "Importing..." : "Import"}
      </button>
    </form>
  );
}
