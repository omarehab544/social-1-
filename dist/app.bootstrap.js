"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = require("express-rate-limit");
const globalErrorHandling_1 = require("./common/utils/globalErrorHandling");
const auth_controller_js_1 = __importDefault(require("./modules/auth/auth.controller.js"));
const user_controller_js_1 = __importDefault(require("./modules/users/user.controller.js"));
const connectionDB_js_1 = __importDefault(require("./DB/connectionDB.js"));
const connection_redis_js_1 = __importDefault(require("./DB/connection.redis.js"));
const app = (0, express_1.default)();
const port = 3000;
const limiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    limit: 100,
});
const bootstrap = async () => {
    app.use(express_1.default.json(), (0, cors_1.default)(), (0, helmet_1.default)(), limiter);
    await (0, connectionDB_js_1.default)();
    await (0, connection_redis_js_1.default)();
    app.use("/auth", auth_controller_js_1.default);
    app.use("/users", user_controller_js_1.default);
    app.get('/', (req, res, next) => {
        res.status(200).json({ message: "hello on my app" });
    });
    app.use("{/*demo}", (req, res, next) => {
        throw new globalErrorHandling_1.AppError(`Url:${req.originalUrl} with method:${req.method} not found`, 404);
    });
    app.use(globalErrorHandling_1.globalErrorHandling);
    app.listen(port, () => console.log(`Example app listening on port ${port}!`));
};
exports.default = bootstrap;
