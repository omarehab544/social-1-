"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmailOtp = void 0;
const hash_js_1 = require("../../common/middleware/security/hash.js");
const sendEmail_js_1 = require("../../common/service/sendEmail.js");
const email_template_js_1 = require("../../common/utils/email.template.js");
const event_js_1 = require("../../common/utils/event.js");
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const userModel_js_1 = __importDefault(require("../../DB/models/userModel.js"));
const redis_service_js_1 = require("../../DB/services/redis.service.js");
const sendEmailOtp = async ({ email, isConfirmed, subject = "Confirm Email", }) => {
    const isBlocked = await (0, redis_service_js_1.ttl)(`otp::block::${email}`);
    if (isBlocked > 0)
        throw new globalErrorHandling_js_1.AppError(`you are blocked, you can resend otp after ${isBlocked} seconds`, 429);
    const ttlOtp = await (0, redis_service_js_1.ttl)(`otp::${email}`);
    if (ttlOtp > 0)
        throw new globalErrorHandling_js_1.AppError(`you can resend otp after ${ttlOtp} seconds`, 429);
    const maxOtp = Number(await (0, redis_service_js_1.getValue)(`otp::max::${email}`)) || 0;
    if (maxOtp >= 3) {
        await (0, redis_service_js_1.setValue)({ key: `otp::block::${email}`, value: 1, ttl: 5 * 60 });
        throw new globalErrorHandling_js_1.AppError("you have exceeded the maximum number of tries", 429);
    }
    const user = await userModel_js_1.default.findOne({ email, isConfirmed });
    if (!user)
        throw new globalErrorHandling_js_1.AppError("email not exist or already confirmed", 404);
    const otp = (0, sendEmail_js_1.generateOtp)();
    await (0, redis_service_js_1.setValue)({ key: `otp::${email}`, value: await (0, hash_js_1.Hash)(otp), ttl: 10 * 60 });
    event_js_1.eventEmitter.emit("send-email", { to: email, subject, html: (0, email_template_js_1.emailTemplate)(otp) });
    await (0, redis_service_js_1.incrWithTtl)({ key: `otp::max::${email}`, ttl: 5 * 60 });
};
exports.sendEmailOtp = sendEmailOtp;
