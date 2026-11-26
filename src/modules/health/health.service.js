
import { getDatabaseStatus } from "../../config/database.js";

export const getHealthStatus = () => {
  const database = getDatabaseStatus();

  return {
    server: "running",
    database,
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
  };
};
