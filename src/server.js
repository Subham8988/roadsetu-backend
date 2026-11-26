
import "dotenv/config";

import http from "node:http";
import mongoose from "mongoose";

import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";

const server = http.createServer(app);

const startServer = async () => {
  try {
    await connectDatabase();

    server.listen(env.PORT, () => {
      console.log("RoadSetu Backend Started");
      console.log(`Port: ${env.PORT}`);
      console.log(`API: http://localhost:${env.PORT}${env.API_PREFIX}`);
    });
  } catch (error) {
    console.error("Startup failed:", error);
    process.exit(1);
  }
};

startServer();
