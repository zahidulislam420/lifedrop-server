import { createApp } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { env } from "./config/env.js";

async function main() {
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 LifeDrop API listening on http://localhost:${env.PORT}`);
  });

  // Boot even if the database is down; /api/health will report db: "disconnected".
  connectDb().catch((err) => {
    console.error("⚠️  Initial MongoDB connection failed:", err?.message ?? err);
  });

  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received, shutting down...`);
    server.close();
    await disconnectDb().catch(() => undefined);
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

void main();
