import dotenv from "dotenv";

// Load .env, then .env.local (local overrides – same pattern as Next.js)
dotenv.config();
dotenv.config({ path: ".env.local", override: true });

import Fastify from "fastify";
import cors from "@fastify/cors";
import { sessionRoutes } from "./routes/sessions.js";
import { closeAllSessions } from "./session/manager.js";

const PORT = Number(process.env.PORT) || 3001;

async function start() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: ["http://localhost:3000"],
  });

  await app.register(sessionRoutes);

  app.get("/health", async () => ({ ok: true }));

  const shutdown = async () => {
    app.log.info("Shutting down – closing all browser sessions…");
    await closeAllSessions();
    await app.close();
    process.exit(0);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);

  await app.listen({ port: PORT, host: "0.0.0.0" });
  console.log(`accounting-automation listening on http://localhost:${PORT}`);
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
