import mongoose from "mongoose";
import type { Db } from "mongodb";
import { env } from "./env.js";

export async function connectDatabase(): Promise<Db> {
  await mongoose.connect(env.MONGODB_URI);
  const database = mongoose.connection.db;
  if (!database) throw new Error("MongoDB connection did not expose a database");
  console.log("MongoDB connected");
  return database;
}