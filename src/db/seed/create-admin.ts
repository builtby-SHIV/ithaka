import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import bcrypt from "bcryptjs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { admins } from "../schema";
import { env } from "../../env";
import { createAdminSchema } from "../../lib/admin/credentials";

config({ path: ".env.local" });

function askHidden(question: string): Promise<string> {
  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  });
}

async function main() {
  const rawUsername = process.argv[2];
  if (!rawUsername) {
    console.error("Usage: npm run admin:create -- <username>");
    process.exit(1);
  }

  const parsed = createAdminSchema.safeParse({
    username: rawUsername,
    password: process.env.ADMIN_PASSWORD ?? (await askHidden(`Password for ${rawUsername}: `)),
  });
  if (!parsed.success) {
    console.error(parsed.error.issues.map((i) => i.message).join("\n"));
    process.exit(1);
  }
  const { username, password } = parsed.data;

  const client = postgres(env().DATABASE_URL, { max: 1 });
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await drizzle(client)
      .insert(admins)
      .values({ username, passwordHash })
      .onConflictDoUpdate({ target: admins.username, set: { passwordHash } });
    console.log(`Admin "${username}" saved.`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
