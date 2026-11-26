"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOtp = exports.sendEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const node_crypto_1 = require("node:crypto");
const config_service_js_1 = require("../../config/config.service.js");
const transporter = nodemailer_1.default.createTransport({
    service: "gmail",
    auth: { user: config_service_js_1.EMAIL, pass: config_service_js_1.EMAIL_PASSWORD },
});
const sendEmail = async ({ to, subject, html }) => {
    const info = await transporter.sendMail({ from: `"Social App" <${config_service_js_1.EMAIL}>`, to, subject, html });
    return info.accepted.length > 0;
};
exports.sendEmail = sendEmail;
const generateOtp = () => (0, node_crypto_1.randomInt)(100000, 1000000).toString();
exports.generateOtp = generateOtp;
