import { existsSync } from "node:fs";
if (process.env.TELEGRAM_ENABLED !== "0" && existsSync(".env"))
  process.loadEnvFile(".env");
export const port = Number(process.env.PORT || 4173),
  dir = process.env.DATA_DIR || "data";
