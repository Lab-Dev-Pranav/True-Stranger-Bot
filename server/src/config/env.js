import dotenv from "dotenv";

dotenv.config();

const TELEGRAM_BOT_TOKEN_PATTERN = /^\d{6,}:[A-Za-z0-9_-]{20,}$/;

const required = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
};

const telegramBotToken = (name) => {
  const value = required(name).trim();

  if (value === "replace_with_your_telegram_bot_token") {
    throw new Error(
      "BOT_TOKEN is still set to the placeholder value. Replace it with the real Telegram bot token from BotFather.",
    );
  }

  if (!TELEGRAM_BOT_TOKEN_PATTERN.test(value)) {
    throw new Error(
      "BOT_TOKEN does not look like a valid Telegram bot token. It should look like 123456789:AA....",
    );
  }

  return value;
};

const numberValue = (name, fallback) => {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }

  const parsed = Number(raw);
  if (Number.isNaN(parsed)) {
    throw new Error(`${name} must be a number`);
  }

  return parsed;
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: numberValue("PORT", 3000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  botToken: telegramBotToken("BOT_TOKEN"),
  mongoUri: required("MONGODB_URI"),
  maxChatsPerHour: numberValue("MAX_CHATS_PER_HOUR", 20),
  randomRematchCooldownMinutes: numberValue("RANDOM_REMATCH_COOLDOWN_MINUTES", 60),
  reportTempBanThreshold: numberValue("REPORT_TEMP_BAN_THRESHOLD", 4),
  reportPermBanThreshold: numberValue("REPORT_PERM_BAN_THRESHOLD", 11),
  tempBanHours: numberValue("TEMP_BAN_HOURS", 24),
  verificationProvider: process.env.VERIFICATION_PROVIDER ?? "none",
  awsRegion: process.env.AWS_REGION ?? "",
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
};
