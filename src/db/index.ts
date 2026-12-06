import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { env } from "@/env";

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
const client = globalForDb.pg ?? postgres(env().DATABASE_URL, { max: 10 });
if (env().NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
