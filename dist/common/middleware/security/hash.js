"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompareHash = exports.Hash = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const Hash = (plainText, saltRounds = 12) => bcrypt_1.default.hash(plainText, saltRounds);
exports.Hash = Hash;
const CompareHash = (plainText, hashed) => bcrypt_1.default.compare(plainText, hashed);
exports.CompareHash = CompareHash;
