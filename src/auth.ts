import NextAuth, { CredentialsSignin } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { accounts } from "@/db/schema";

class GoogleOnlyAccount extends CredentialsSignin {
  code = "google_only";
}

const credentialsSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

const uidSchema = z.uuid().catch("");

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Google,
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const [acc] = await db.select().from(accounts).where(eq(accounts.email, email)).limit(1);
        if (!acc) return null;
        if (!acc.passwordHash) throw new GoogleOnlyAccount();
        if (!(await bcrypt.compare(password, acc.passwordHash))) return null;
        return { id: acc.id, email: acc.email, name: acc.name };
      },
    }),
  ],
  callbacks: {
    signIn({ account, profile }) {
      if (account?.provider === "google") return profile?.email_verified === true;
      return true;
    },
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google" && profile?.email && profile.sub) {
        token.uid = await upsertGoogleAccount(profile.sub, profile.email, profile.name ?? null);
      } else if (account?.provider === "credentials" && user?.id) {
        token.uid = user.id;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = uidSchema.parse(token.uid);
      return session;
    },
  },
});

async function upsertGoogleAccount(googleId: string, rawEmail: string, name: string | null) {
  const email = rawEmail.toLowerCase();

  const [byGoogle] = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.googleId, googleId)).limit(1);
  if (byGoogle) return byGoogle.id;

  const [byEmail] = await db.select().from(accounts).where(eq(accounts.email, email)).limit(1);
  if (byEmail) {
    await db
      .update(accounts)
      .set({ googleId, name: byEmail.name ?? name })
      .where(eq(accounts.id, byEmail.id));
    return byEmail.id;
  }

  const [created] = await db.insert(accounts).values({ email, name, googleId }).returning({ id: accounts.id });
  return created.id;
}
