"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import type { Recipient } from "@/lib/drafting/recipients";
import { createDraft } from "../actions";

type GoalOption = { value: string; label: string; needsRole: boolean };

export function NewDraftForm({
  startupId,
  recipients,
  goals,
}: {
  startupId: string;
  recipients: Recipient[];
  goals: GoalOption[];
}) {
  const [state, action, pending] = useActionState(createDraft, undefined);
  const [goal, setGoal] = useState(goals[0].value);
  const needsRole = goals.find((g) => g.value === goal)?.needsRole ?? false;
  const defaultFounder = recipients.find((r) => r.verified) ?? recipients[0];

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="startupId" value={startupId} />
      <fieldset disabled={pending} className="flex flex-col gap-4">
        <Field>
          <Label htmlFor="founderId">To</Label>
          <NativeSelect id="founderId" name="founderId" defaultValue={defaultFounder.id}>
            {recipients.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} {r.email ? `<${r.email}>` : "(no verified email yet)"}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <Label htmlFor="goal">What is this email for?</Label>
          <NativeSelect id="goal" name="goal" value={goal} onChange={(e) => setGoal(e.target.value)}>
            {goals.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        {needsRole && (
          <Field>
            <Label htmlFor="role">Role</Label>
            <Input id="role" name="role" placeholder="e.g. Backend Engineer" maxLength={120} />
          </Field>
        )}
        <Field>
          <Label htmlFor="instruction">
            Anything specific to mention? <span className="font-normal text-ink-faint">Optional</span>
          </Label>
          <Textarea
            id="instruction"
            name="instruction"
            rows={3}
            maxLength={500}
            placeholder="e.g. Mention that I use their product daily. Keep it casual."
          />
        </Field>
      </fieldset>
      {pending && <Alert variant="info">Writing your email. This can take up to a minute.</Alert>}
      {state?.error && <Alert variant="error">{state.error}</Alert>}
      <Button type="submit" loading={pending} className="w-full sm:w-auto sm:self-start">
        {pending ? "Writing draft…" : "Write draft"}
      </Button>
    </form>
  );
}
