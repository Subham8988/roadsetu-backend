
import { ApiResponse } from "../../utils/ApiResponse.js";
import { getHealthStatus } from "./health.service.js";

export const healthCheck = (req, res) => {
  const health = getHealthStatus();

  const isHealthy = health.database === "connected";

  return res
    .status(isHealthy ? 200 : 503)
    .json(
      new ApiResponse(
        isHealthy ? 200 : 503,
        isHealthy
          ? "RoadSetu API is running"
          : "RoadSetu database is unavailable",
        health
      )
    );
};
