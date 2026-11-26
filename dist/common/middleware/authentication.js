"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authentication = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_service_js_1 = require("../../config/config.service.js");
const userModel_js_1 = __importDefault(require("../../DB/models/userModel.js"));
const redis_service_js_1 = require("../../DB/services/redis.service.js");
const globalErrorHandling_js_1 = require("../utils/globalErrorHandling.js");
const UserModel = userModel_js_1.default;
const authentication = async (req, res, next) => {
    const { authorization } = req.headers;
    if (!authorization?.startsWith("Bearer ")) {
        throw new globalErrorHandling_js_1.AppError("token not exist", 401);
    }
    const token = authorization.split(" ")[1];
    let decode;
    try {
        decode = jsonwebtoken_1.default.verify(token, config_service_js_1.ACCESS_TOKEN_SECRET);
    }
    catch {
        throw new globalErrorHandling_js_1.AppError("invalid or expired token", 401);
    }
    if (!decode?.id)
        throw new globalErrorHandling_js_1.AppError("invalid token", 401);
    const user = await UserModel.findById(decode.id);
    if (!user)
        throw new globalErrorHandling_js_1.AppError("user not exist", 401);
    if (!user.isConfirmed)
        throw new globalErrorHandling_js_1.AppError("user not confirmed yet", 403);
    if ((await (0, redis_service_js_1.ttl)(`revoke_token::${user._id}::${decode.jti}`)) > 0) {
        throw new globalErrorHandling_js_1.AppError("revoked token, you should login again", 401);
    }
    const logoutAllAt = Number(await (0, redis_service_js_1.getValue)(`logout_all::${user._id}`)) || 0;
    if (decode.iat < logoutAllAt)
        throw new globalErrorHandling_js_1.AppError("session expired, you should login again", 401);
    req.user = user;
    req.decode = decode;
    next();
};
exports.authentication = authentication;
