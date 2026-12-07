"use client";

import { useActionState, useState } from "react";
import { Dialog } from "radix-ui";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { hasPlaceholder as containsPlaceholder } from "@/lib/drafting/placeholder";
import { regenerateDraft, saveDraft, sendDraft } from "../actions";

type Person = { name: string; email: string };

export type SendInfo =
  | { kind: "ready"; from: string; to: Person }
  | { kind: "connect"; href: string; error?: string }
  | { kind: "no_email" }
  | { kind: "sent"; sentAt: string; to: string; from: string };

const sentFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function SendDialog({
  id,
  subject,
  body,
  from,
  to,
  disabled,
}: {
  id: string;
  subject: string;
  body: string;
  from: string;
  to: Person;
  disabled: boolean;
}) {
  const [state, send, sending] = useActionState(sendDraft, undefined);
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !sending && setOpen(next)}>
      <Dialog.Trigger asChild>
        <Button type="button" disabled={disabled}>
          Send email
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-50 bg-night/40" />
        <Dialog.Content className="dialog-panel fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-[18px] bg-surface p-5 shadow-[0_0_0_1px_var(--color-line),0_24px_48px_-12px_rgb(14_29_59/0.35)] sm:p-6">
          <div className="flex flex-col gap-1.5">
            <Dialog.Title className="text-[1.125rem] font-medium text-ink">
              Send this email?
            </Dialog.Title>
            <Dialog.Description className="text-[0.875rem] leading-normal text-ink-muted">
              It goes out from your Gmail and lands in your Sent folder. You
              can&rsquo;t unsend it from Ithaka.
            </Dialog.Description>
          </div>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 rounded-[12px] bg-canvas p-3 text-[0.875rem]">
            <dt className="text-ink-faint">From</dt>
            <dd className="break-words text-ink">{from}</dd>
            <dt className="text-ink-faint">To</dt>
            <dd className="break-words text-ink">
              {to.name} &lt;{to.email}&gt;
            </dd>
            <dt className="text-ink-faint">Subject</dt>
            <dd className="break-words text-ink">{subject}</dd>
          </dl>
          <p className="max-h-48 overflow-y-auto rounded-[12px] border border-line p-3 text-[0.875rem] leading-relaxed whitespace-pre-wrap text-ink-soft">
            {body}
          </p>
          {state?.error && <Alert variant="error">{state.error}</Alert>}
          <form
            action={send}
            className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
          >
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="subject" value={subject} />
            <input type="hidden" name="body" value={body} />
            <Dialog.Close asChild>
              <Button type="button" variant="outline" disabled={sending}>
                Cancel
              </Button>
            </Dialog.Close>
            <Button type="submit" loading={sending}>
              {sending ? "Sending…" : "Send now"}
            </Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function DraftEditor({
  id,
  subject,
  body,
  send,
}: {
  id: string;
  subject: string;
  body: string;
  send: SendInfo;
}) {
  const [saveState, save, saving] = useActionState(saveDraft, undefined);
  const [regenState, regenerate, regenerating] = useActionState(
    regenerateDraft,
    undefined,
  );
  const [current, setCurrent] = useState({ subject, body });
  const [dirty, setDirty] = useState(false);
  const [copied, setCopied] = useState(false);
  const hasPlaceholder =
    containsPlaceholder(current.subject) || containsPlaceholder(current.body);
  const busy = saving || regenerating;
  const sent = send.kind === "sent";

  async function copy() {
    await navigator.clipboard.writeText(
      `Subject: ${current.subject}\n\n${current.body}`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent>
          <form
            action={save}
            onSubmit={() => setDirty(false)}
            className="flex flex-col gap-4"
          >
            <input type="hidden" name="id" value={id} />
            <fieldset
              disabled={regenerating || sent}
              className="flex flex-col gap-4"
            >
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
            {sent && (
              <Alert variant="success">
                Sent to {send.to} from {send.from} on{" "}
                {sentFormat.format(new Date(send.sentAt))}.
              </Alert>
            )}
            {!sent && hasPlaceholder && (
              <Alert variant="warning">
                This draft still has a [placeholder]. Fill it in before sending.
              </Alert>
            )}
            {send.kind === "connect" && send.error && (
              <Alert variant="error">{send.error}</Alert>
            )}
            {saveState?.error && (
              <Alert variant="error">{saveState.error}</Alert>
            )}
            {saveState?.saved && !dirty && (
              <Alert variant="success">Saved.</Alert>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {send.kind === "ready" && (
                <SendDialog
                  id={id}
                  subject={current.subject}
                  body={current.body}
                  from={send.from}
                  to={send.to}
                  disabled={
                    busy ||
                    hasPlaceholder ||
                    !current.subject.trim() ||
                    !current.body.trim()
                  }
                />
              )}
              {!sent && (
                <Button
                  type="submit"
                  variant={send.kind === "ready" ? "outline" : "default"}
                  loading={saving}
                  disabled={!dirty || regenerating}
                >
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={copy}
                disabled={busy}
              >
                {copied ? "Copied" : "Copy email"}
              </Button>
              {send.kind === "connect" &&
                (dirty ? (
                  <Button type="button" variant="outline" disabled>
                    Save, then connect Gmail to send
                  </Button>
                ) : (
                  <Button asChild variant="outline">
                    <a href={send.href}>Connect Gmail to send</a>
                  </Button>
                ))}
            </div>
            {send.kind === "no_email" && (
              <p className="text-[0.8125rem] text-ink-muted">
                Ithaka can send this once the founder has a verified email.
                Until then, copy it and send it yourself.
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {!sent && (
        <Card>
          <CardHeader>
            <CardTitle>Not quite right?</CardTitle>
            <CardDescription>
              Write a new version, with a note on what to change.
            </CardDescription>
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
              {dirty && (
                <Alert variant="warning">
                  Regenerating replaces your unsaved edits.
                </Alert>
              )}
              {regenerating && (
                <Alert variant="info">
                  Writing a new version. This can take up to a minute.
                </Alert>
              )}
              {regenState?.error && (
                <Alert variant="error">{regenState.error}</Alert>
              )}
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
      )}
    </div>
  );
}
