import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { SailMark } from "@/components/brand/sail-mark";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { getCurrentAccount } from "@/lib/current-user";
import { AuthForm } from "./auth-form";
import { googleSignIn } from "./actions";

const ERRORS: Record<string, string> = {
  AccessDenied: "Google sign-in was denied. Check that your Google email is verified.",
  OAuthCallbackError: "Google sign-in was cancelled.",
  Configuration: "Sign-in is misconfigured on the server.",
};

const searchSchema = z.object({
  error: z.string().optional().catch(undefined),
  mode: z.enum(["login", "signup"]).optional().catch(undefined),
});

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.4-.2-2H12v3.9h6c-.1 1-.8 2.5-2.3 3.5l3.6 2.8c2.1-2 3.3-4.9 3.3-8.2z" />
      <path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5l-3.7 2.9C3.9 20.6 7.6 23 12 23z"
      />
      <path fill="#FBBC05" d="M5.8 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.5.4-2.1L2.1 7C1.4 8.5 1 10.2 1 12s.4 3.5 1.1 5l3.7-2.9z" />
      <path
        fill="#EA4335"
        d="M12 5.4c1.6 0 2.8.7 3.5 1.3l2.6-2.5C16.5 2.8 14.5 2 12 2 7.6 2 3.9 4.4 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z"
      />
    </svg>
  );
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentAccount()) redirect("/");
  const { error, mode } = searchSchema.parse(await searchParams);
  const message = error ? (ERRORS[error] ?? "Sign-in failed. Please try again.") : null;
  const initialMode = mode ?? "login";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
      <div className="flex w-full max-w-[400px] flex-col gap-6">
        <Link
          href="/"
          className="flex items-center gap-2 self-center rounded-md font-serif text-[1.75rem] leading-none text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <SailMark className="size-7" />
          Ithaka
        </Link>
        <Card>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-1 text-center">
              <h1 className="text-[1.375rem] leading-tight font-normal tracking-[-0.01em] text-ink">
                {initialMode === "signup" ? "Create your account" : "Welcome back"}
              </h1>
              <p className="text-[0.875rem] text-ink-muted">Before you email a founder, open Ithaka.</p>
            </div>
            {message && <Alert variant="error">{message}</Alert>}
            <form action={googleSignIn}>
              <SubmitButton variant="outline" className="w-full">
                <GoogleIcon />
                Continue with Google
              </SubmitButton>
            </form>
            <div className="flex items-center gap-3 text-[0.8125rem] text-ink-faint">
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>
            <AuthForm initialMode={initialMode} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
