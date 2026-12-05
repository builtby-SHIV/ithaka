"use server";

import { AuthError } from "next-auth";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { db } from "@/db";
import { accounts } from "@/db/schema";

export type AuthState = { error?: string; name?: string; email?: string } | undefined;

const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export async function signup(_: AuthState, formData: FormData): Promise<AuthState> {
  const echo = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ...echo, error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;

  const [existing] = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.email, email)).limit(1);
  if (existing) return { ...echo, error: "An account with this email already exists. Log in instead." };

  await db.insert(accounts).values({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  await signIn("credentials", { email, password, redirectTo: "/" });
}

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const echo = { email: String(formData.get("email") ?? "") };
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/",
    });
  } catch (e) {
    if (e instanceof AuthError) {
      if (e.type === "CredentialsSignin" && "code" in e && e.code === "google_only") {
        return { ...echo, error: "This account uses Google sign-in. Continue with Google." };
      }
      return { ...echo, error: e.type === "CredentialsSignin" ? "Invalid email or password." : "Something went wrong. Try again." };
    }
    throw e;
  }
}

export async function googleSignIn() {
  await signIn("google", { redirectTo: "/" });
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
