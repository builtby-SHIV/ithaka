import { z } from "zod";

export const adminUsername = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(64, "Username must be at most 64 characters")
  .regex(/^[a-z0-9._-]+$/, "Username can only contain letters, numbers, dots, dashes and underscores");

export const adminNewPassword = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .max(72, "Password must be at most 72 characters");

export const adminLoginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Enter your username and password.").max(64, "Invalid username or password."),
  password: z.string().min(1, "Enter your username and password.").max(200, "Invalid username or password."),
});

export const createAdminSchema = z.object({ username: adminUsername, password: adminNewPassword });
