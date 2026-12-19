import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { Db } from "mongodb";
import { env } from "../config/env.js";

function createAuth(database: Db) {
  return betterAuth({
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

let authInstance: ReturnType<typeof createAuth> | undefined;

export function initializeAuth(database: Db) {
  authInstance = createAuth(database);
}

export function getAuth() {
  if (!authInstance) throw new Error("Auth has not been initialized");
  return authInstance;
}
