import cors from "cors";
import express from "express";
import morgan from "morgan";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { createBot } from "./bot/createBot.js";
import { createApiRouter } from "./routes/api.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, "../../client/dist");

const start = async () => {
  await connectDatabase(env.mongoUri);

  const bot = createBot(env);
  await bot.launch();
  console.log(`Telegram bot started: @${bot.botInfo?.username ?? "unknown"}`);

  const app = express();
  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json());
  app.use(morgan("dev"));
  app.use("/api", createApiRouter(bot));

  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        next();
        return;
      }

      res.sendFile(path.join(clientDistPath, "index.html"));
    });
  }

  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  });

  const server = app.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down.`);
    await bot.stop(signal);
    server.close(() => process.exit(0));
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
};

start().catch((error) => {
  console.error("Startup failed", error);
  process.exit(1);
});

