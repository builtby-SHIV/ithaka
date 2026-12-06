import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../db/schema";
import { env } from "../env";

export type WorkerDb = PostgresJsDatabase<typeof schema>;

export function createWorkerDb() {
  const client = postgres(env().DATABASE_URL, { max: 5 });
  return { db: drizzle(client, { schema }), close: () => client.end() };
}
