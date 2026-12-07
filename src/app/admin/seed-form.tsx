"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { seedFromInput } from "./actions";
import { MAX_SEED_TEXT_CHARS, seedFormSchema } from "@/lib/admin/seed-form";

const PLACEHOLDER = `One startup per line, optional website and GitHub in brackets, founders after a colon:
Composio (https://composio.dev, github.com/ComposioHQ/composio): Karan Vaidya, Soham Ganatra
HydraDB (hydradb.com): Nishkarsh Srivastava

or JSON:
[{ "name": "Composio", "website": "https://composio.dev", "github_repo": "https://github.com/ComposioHQ/composio", "founders": ["Karan Vaidya", "Soham Ganatra"] }]`;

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
    <form action={submit} className="flex flex-col gap-4">
      <fieldset disabled={pending} className="flex flex-col gap-4">
        <Field>
          <Label htmlFor="seed-file">JSON file</Label>
          <Input id="seed-file" type="file" name="file" accept=".json,application/json,.txt,text/plain" />
        </Field>
        <Field>
          <Label htmlFor="seed-text">Or paste JSON or text</Label>
          <Textarea
            id="seed-text"
            name="text"
            rows={8}
            maxLength={MAX_SEED_TEXT_CHARS}
            placeholder={PLACEHOLDER}
            className="font-mono text-[0.8125rem]"
          />
        </Field>
      </fieldset>
      {error && <Alert variant="error">{error}</Alert>}
      {!clientError && state?.result && (
        <Alert variant="success">
          Imported {state.result.startups} startups ({state.result.startupsAdded} new, {state.result.startupsUpdated} updated with
          website or GitHub) and {state.result.founders} founders ({state.result.foundersAdded} new). {state.result.jobsQueued}{" "}
          jobs queued. Existing entries were left unchanged.
        </Alert>
      )}
      <Button type="submit" loading={pending} className="w-full sm:w-auto sm:self-start">
        {pending ? "Importing…" : "Import"}
      </Button>
    </form>
  );
}
