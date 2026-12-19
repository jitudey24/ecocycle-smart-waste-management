import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { initializeAuth } from "./lib/auth.js";

const database = await connectDatabase();
initializeAuth(database);
const { createApp } = await import("./app.js");
const app = createApp();
app.listen(env.PORT, () => console.log(`EcoCycle API listening on port ${env.PORT}`));