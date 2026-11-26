
import "dotenv/config";

const requiredEnvVariables = ["MONGODB_URI"];



for (const variable of requiredEnvVariables) {
  if (!process.env[variable]) {
    throw new Error(
      `Missing required environment variable: ${variable}`
    );
  }
}

export const env = Object.freeze({
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI: process.env.MONGODB_URI,
  API_PREFIX: process.env.API_PREFIX || "/api/v1",
});
