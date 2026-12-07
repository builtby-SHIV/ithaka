"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { regenerateDraft, saveDraft } from "../actions";

const PLACEHOLDER = /\[[^\]\n]{2,40}\]/;

export function DraftEditor({ id, subject, body }: { id: string; subject: string; body: string }) {
  const [saveState, save, saving] = useActionState(saveDraft, undefined);
  const [regenState, regenerate, regenerating] = useActionState(regenerateDraft, undefined);
  const [current, setCurrent] = useState({ subject, body });
  const [dirty, setDirty] = useState(false);
  const [copied, setCopied] = useState(false);
  const hasPlaceholder = PLACEHOLDER.test(current.subject) || PLACEHOLDER.test(current.body);
  const busy = saving || regenerating;

  async function copy() {
    await navigator.clipboard.writeText(`Subject: ${current.subject}\n\n${current.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent>
          <form action={save} onSubmit={() => setDirty(false)} className="flex flex-col gap-4">
            <input type="hidden" name="id" value={id} />
            <fieldset disabled={regenerating} className="flex flex-col gap-4">
              <Field>
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  name="subject"
                  value={current.subject}
                  maxLength={150}
                  onChange={(e) => {
                    setCurrent({ ...current, subject: e.target.value });
                    setDirty(true);
                  }}
                />
              </Field>
              <Field>
                <Label htmlFor="body">Body</Label>
                <Textarea
                  id="body"
                  name="body"
                  rows={14}
                  value={current.body}
                  maxLength={5000}
                  onChange={(e) => {
                    setCurrent({ ...current, body: e.target.value });
                    setDirty(true);
                  }}
                  className={regenerating ? "animate-pulse" : undefined}
                />
              </Field>
            </fieldset>
            {hasPlaceholder && <Alert variant="warning">This draft still has a [placeholder]. Fill it in before sending.</Alert>}
            {saveState?.error && <Alert variant="error">{saveState.error}</Alert>}
            {saveState?.saved && !dirty && <Alert variant="success">Saved.</Alert>}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="submit" loading={saving} disabled={!dirty || regenerating}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
              <Button type="button" variant="outline" onClick={copy} disabled={busy}>
                {copied ? "Copied" : "Copy email"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Not quite right?</CardTitle>
          <CardDescription>Write a new version, with a note on what to change.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={regenerate} className="flex flex-col gap-4">
            <input type="hidden" name="id" value={id} />
            <Field>
              <Label htmlFor="regen-instruction" className="sr-only">
                What to change
              </Label>
              <Textarea
                id="regen-instruction"
                name="instruction"
                rows={2}
                maxLength={500}
                disabled={regenerating}
                placeholder="Optional: shorter, more casual, lead with my fintech project"
              />
            </Field>
            {dirty && <Alert variant="warning">Regenerating replaces your unsaved edits.</Alert>}
            {regenerating && <Alert variant="info">Writing a new version. This can take up to a minute.</Alert>}
            {regenState?.error && <Alert variant="error">{regenState.error}</Alert>}
            <Button
              type="submit"
              variant="outline"
              loading={regenerating}
              disabled={saving}
              className="w-full sm:w-auto sm:self-start"
            >
              {regenerating ? "Writing new version…" : "Regenerate"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
