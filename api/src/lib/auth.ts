import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { Db } from "mongodb";
import { env } from "../config/env.js";

let authInstance: ReturnType<typeof betterAuth> | undefined;

export function initializeAuth(database: Db) {
  authInstance = betterAuth({
    database: mongodbAdapter(database, { transaction: false }),
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.CLIENT_URL],
    emailAndPassword: { enabled: true },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "CUSTOMER", input: false },
        isActive: { type: "boolean", required: false, defaultValue: true, input: false }
      }
    }
  });
}

export function getAuth() {
  if (!authInstance) throw new Error("Auth has not been initialized");
  return authInstance;
}