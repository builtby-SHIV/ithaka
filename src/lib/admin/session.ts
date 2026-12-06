import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { env } from "@/env";

const COOKIE = "ithaka_admin";
const TTL_SECONDS = 8 * 60 * 60;

const payloadSchema = z.object({ sub: z.uuid() });

function key() {
  return new TextEncoder().encode(`admin:${env().AUTH_SECRET}`);
}

export async function createAdminSession(adminId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(key());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: TTL_SECONDS,
  });
}

export const getAdmin = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    const claims = payloadSchema.safeParse(payload);
    if (!claims.success) return null;
    const [admin] = await db
      .select({ id: admins.id, username: admins.username })
      .from(admins)
      .where(eq(admins.id, claims.data.sub))
      .limit(1);
    return admin ?? null;
  } catch {
    return null;
  }
});

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function destroyAdminSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}
