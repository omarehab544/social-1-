"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const userModel_js_1 = __importDefault(require("../../DB/models/userModel.js"));
const hash_js_1 = require("../../common/middleware/security/hash.js");
const encrypt_js_1 = require("../../common/middleware/security/encrypt.js");
const sendEmail_js_1 = require("../../common/service/sendEmail.js");
const email_template_js_1 = require("../../common/utils/email.template.js");
const event_js_1 = require("../../common/utils/event.js");
const redis_service_js_1 = require("../../DB/services/redis.service.js");
const auth_helper_js_1 = require("./auth.helper.js");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const node_crypto_1 = require("node:crypto");
const google_auth_library_1 = require("google-auth-library");
const config_service_js_1 = require("../../config/config.service.js");
const ACCESS_EXPIRES_IN = 15 * 60;
const REFRESH_EXPIRES_IN = 7 * 24 * 60 * 60;
const googleClient = new google_auth_library_1.OAuth2Client();
class AuthService {
    _userModel = userModel_js_1.default;
    //===============================signUp==========================================
    signUp = async (req, res) => {
        const { fName, lName, email, password, gender, phone } = req.body;
        if (await this._userModel.findOne({ email })) {
            throw new globalErrorHandling_js_1.AppError("email already exist", 409);
        }
        const user = await this._userModel.create({
            fName,
            lName,
            email,
            password: await (0, hash_js_1.Hash)(password),
            isConfirmed: false,
            ...(gender && { gender }),
            ...(phone && { phone: (0, encrypt_js_1.Encrypt)(phone) }),
        });
        const otp = (0, sendEmail_js_1.generateOtp)();
        await (0, redis_service_js_1.setValue)({ key: `otp::${email}`, value: await (0, hash_js_1.Hash)(otp), ttl: 2 * 60 });
        await (0, redis_service_js_1.setValue)({ key: `otp::max::${email}`, value: 1, ttl: 5 * 60 });
        event_js_1.eventEmitter.emit("send-email", {
            to: email,
            subject: "Confirm Email",
            html: (0, email_template_js_1.emailTemplate)(otp),
        });
        res.status(201).json({ message: "done", user: { _id: user._id, fName, lName, email } });
    };
    //===============================signIn==========================================
    signIn = async (req, res) => {
        const { email, password } = req.body;
        const user = await this._userModel.findOne({ email });
        if (!user || !(await (0, hash_js_1.CompareHash)(password, user.password))) {
            throw new globalErrorHandling_js_1.AppError("invalid email or password", 401);
        }
        if (!user.isConfirmed)
            throw new globalErrorHandling_js_1.AppError("please confirm your email first", 403);
        const tokenId = (0, node_crypto_1.randomUUID)();
        const access_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_js_1.ACCESS_TOKEN_SECRET, {
            expiresIn: ACCESS_EXPIRES_IN,
            jwtid: tokenId,
        });
        const refresh_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_js_1.REFRESH_TOKEN_SECRET, {
            expiresIn: REFRESH_EXPIRES_IN,
            jwtid: tokenId,
        });
        res.status(200).json({ message: "done", access_token, refresh_token });
    };
    //===============================confirmEmail==========================================
    confirmEmail = async (req, res) => {
        const { email, otp } = req.body;
        const otpValue = await (0, redis_service_js_1.getValue)(`otp::${email}`);
        if (!otpValue)
            throw new globalErrorHandling_js_1.AppError("otp expired", 400);
        if (!(await (0, hash_js_1.CompareHash)(otp, otpValue)))
            throw new globalErrorHandling_js_1.AppError("Invalid otp", 400);
        const user = await this._userModel.findOneAndUpdate({ email, isConfirmed: false }, { isConfirmed: true }, { new: true });
        if (!user)
            throw new globalErrorHandling_js_1.AppError("user not exist or already confirmed", 400);
        await (0, redis_service_js_1.deleteKey)(`otp::${email}`, `otp::max::${email}`);
        res.status(200).json({ message: "email confirmed" });
    };
    //===============================reSendOtp==========================================
    reSendOtp = async (req, res) => {
        const { email } = req.body;
        await (0, auth_helper_js_1.sendEmailOtp)({ email, isConfirmed: false });
        res.status(200).json({ message: "otp sent" });
    };
    //===============================refreshToken==========================================
    refreshToken = async (req, res) => {
        const { refresh_token } = req.body;
        let decode;
        try {
            decode = jsonwebtoken_1.default.verify(refresh_token, config_service_js_1.REFRESH_TOKEN_SECRET);
        }
        catch {
            throw new globalErrorHandling_js_1.AppError("invalid or expired refresh token", 401);
        }
        const user = await this._userModel.findById(decode.id);
        if (!user || !user.isConfirmed)
            throw new globalErrorHandling_js_1.AppError("user not exist", 401);
        if ((await (0, redis_service_js_1.ttl)(`revoke_token::${user._id}::${decode.jti}`)) > 0) {
            throw new globalErrorHandling_js_1.AppError("revoked token, you should login again", 401);
        }
        const logoutAllAt = Number(await (0, redis_service_js_1.getValue)(`logout_all::${user._id}`)) || 0;
        if (decode.iat < logoutAllAt)
            throw new globalErrorHandling_js_1.AppError("session expired, you should login again", 401);
        await (0, redis_service_js_1.setValue)({
            key: `revoke_token::${user._id}::${decode.jti}`,
            value: 1,
            ttl: decode.exp - Math.floor(Date.now() / 1000),
        });
        const tokenId = (0, node_crypto_1.randomUUID)();
        const access_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_js_1.ACCESS_TOKEN_SECRET, {
            expiresIn: ACCESS_EXPIRES_IN,
            jwtid: tokenId,
        });
        const new_refresh_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_js_1.REFRESH_TOKEN_SECRET, {
            expiresIn: REFRESH_EXPIRES_IN,
            jwtid: tokenId,
        });
        res.status(200).json({ message: "done", access_token, refresh_token: new_refresh_token });
    };
    //===============================logout==========================================
    logout = async (req, res) => {
        const { flag } = req.query;
        const user = req.user;
        const decode = req.decode;
        if (flag === "all") {
            await (0, redis_service_js_1.setValue)({
                key: `logout_all::${user._id}`,
                value: Math.floor(Date.now() / 1000),
                ttl: REFRESH_EXPIRES_IN,
            });
        }
        else {
            await (0, redis_service_js_1.setValue)({
                key: `revoke_token::${user._id}::${decode.jti}`,
                value: 1,
                ttl: REFRESH_EXPIRES_IN,
            });
        }
        res.status(200).json({ message: "logged out" });
    };
    //===============================forgetPassword==========================================
    forgetPassword = async (req, res) => {
        const { email } = req.body;
        await (0, auth_helper_js_1.sendEmailOtp)({ email, isConfirmed: true, subject: "Forget Password" });
        res.status(200).json({ message: "otp sent" });
    };
    //===============================resetPassword==========================================
    resetPassword = async (req, res) => {
        const { email, otp, password } = req.body;
        const otpValue = await (0, redis_service_js_1.getValue)(`otp::${email}`);
        if (!otpValue)
            throw new globalErrorHandling_js_1.AppError("otp expired", 400);
        if (!(await (0, hash_js_1.CompareHash)(otp, otpValue)))
            throw new globalErrorHandling_js_1.AppError("Invalid otp", 400);
        const user = await this._userModel.findOneAndUpdate({ email, isConfirmed: true }, { password: await (0, hash_js_1.Hash)(password) });
        if (!user)
            throw new globalErrorHandling_js_1.AppError("user not exist", 404);
        await (0, redis_service_js_1.setValue)({
            key: `logout_all::${user._id}`,
            value: Math.floor(Date.now() / 1000),
            ttl: REFRESH_EXPIRES_IN,
        });
        await (0, redis_service_js_1.deleteKey)(`otp::${email}`, `otp::max::${email}`);
        res.status(200).json({ message: "password reset successfully" });
    };
    //===============================signInWithGoogle==========================================
    signInWithGoogle = async (req, res) => {
        const { idToken } = req.body;
        let payload;
        try {
            const ticket = await googleClient.verifyIdToken({ idToken, audience: config_service_js_1.GOOGLE_CLIENT_ID });
            payload = ticket.getPayload();
        }
        catch {
            throw new globalErrorHandling_js_1.AppError("invalid google token", 401);
        }
        if (!payload?.email || !payload.email_verified) {
            throw new globalErrorHandling_js_1.AppError("google account email not verified", 400);
        }
        const email = payload.email.toLowerCase();
        let user = await this._userModel.findOne({ email });
        if (!user) {
            user = await this._userModel.create({
                fName: payload.given_name ?? "User",
                lName: payload.family_name ?? "User",
                email,
                password: await (0, hash_js_1.Hash)((0, node_crypto_1.randomUUID)()),
                isConfirmed: true,
                ...(payload.picture && { profileImage: payload.picture }),
            });
        }
        else if (!user.isConfirmed) {
            user.isConfirmed = true;
            await user.save();
        }
        const tokenId = (0, node_crypto_1.randomUUID)();
        const access_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_js_1.ACCESS_TOKEN_SECRET, {
            expiresIn: ACCESS_EXPIRES_IN,
            jwtid: tokenId,
        });
        const refresh_token = jsonwebtoken_1.default.sign({ id: user._id, email: user.email }, config_service_js_1.REFRESH_TOKEN_SECRET, {
            expiresIn: REFRESH_EXPIRES_IN,
            jwtid: tokenId,
        });
        res.status(200).json({ message: "done", access_token, refresh_token });
    };
}
exports.default = new AuthService();
