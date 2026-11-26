"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Decrypt = exports.Encrypt = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const config_service_js_1 = require("../../../config/config.service.js");
const KEY = Buffer.from(config_service_js_1.ENCRYPTION_KEY, "utf8");
const IV_LENGTH = 16;
const Encrypt = (plainText) => {
    const iv = node_crypto_1.default.randomBytes(IV_LENGTH);
    const cipher = node_crypto_1.default.createCipheriv("aes-256-cbc", KEY, iv);
    const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
    return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
};
exports.Encrypt = Encrypt;
const Decrypt = (text) => {
    const [ivHex, encryptedHex] = text.split(":");
    if (!ivHex || !encryptedHex)
        throw new Error("Invalid encrypted text");
    const decipher = node_crypto_1.default.createDecipheriv("aes-256-cbc", KEY, Buffer.from(ivHex, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(encryptedHex, "hex")), decipher.final()]).toString("utf8");
};
exports.Decrypt = Decrypt;
