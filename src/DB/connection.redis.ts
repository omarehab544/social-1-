import { createClient } from "redis";
import { REDIS_URI } from "../config/config.service.js";

export const redis_client = createClient({
  url: REDIS_URI,
});

redis_client.on("error", (err) => console.error("Redis error:", err.message));

const ConnectRedis = async () => {
  try {
    await redis_client.connect();
    console.log("Redis Connected");
  } catch (error) {
    console.error(`Error: ${(error as Error).message}`);
  }
};

export default ConnectRedis;