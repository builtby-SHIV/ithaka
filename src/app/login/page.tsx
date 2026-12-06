import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { AuthForm } from "./auth-form";
import { googleSignIn } from "./actions";

const ERRORS: Record<string, string> = {
  AccessDenied: "Google sign-in was denied (is your Google email verified?).",
  OAuthCallbackError: "Google sign-in was cancelled.",
  Configuration: "Sign-in is misconfigured on the server.",
};

const searchSchema = z.object({ error: z.string().optional().catch(undefined) });

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if ((await auth())?.user?.id) redirect("/");
  const { error } = searchSchema.parse(await searchParams);
  const message = error ? (ERRORS[error] ?? "Sign-in failed. Please try again.") : null;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold">Ithaka</h1>

      {message && <p className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{message}</p>}

      <form action={googleSignIn}>
        <button className="w-full rounded border p-2 font-medium hover:bg-gray-50">Continue with Google</button>
      </form>

      <div className="text-center text-sm text-gray-500">or</div>

      <AuthForm />
    </main>
  );
}
