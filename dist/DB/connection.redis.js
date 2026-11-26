"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redis_client = void 0;
const redis_1 = require("redis");
const config_service_js_1 = require("../config/config.service.js");
exports.redis_client = (0, redis_1.createClient)({
    url: config_service_js_1.REDIS_URI,
});
exports.redis_client.on("error", (err) => console.error("Redis error:", err.message));
const ConnectRedis = async () => {
    try {
        await exports.redis_client.connect();
        console.log("Redis Connected");
    }
    catch (error) {
        console.error(`Error: ${error.message}`);
    }
};
exports.default = ConnectRedis;
