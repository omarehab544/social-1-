"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePasswordSchema = exports.updatePrivacySchema = exports.searchUsersSchema = exports.updateProfileSchema = exports.getUserProfileSchema = void 0;
const z = __importStar(require("zod"));
const mongoose_1 = require("mongoose");
const user_enum_js_1 = require("../../common/enum/user.enum.js");
exports.getUserProfileSchema = {
    params: z.strictObject({
        userId: z.string().refine((val) => mongoose_1.Types.ObjectId.isValid(val), "invalid user id"),
    }),
};
exports.updateProfileSchema = {
    body: z
        .strictObject({
        fName: z.string().min(3).max(20).trim().optional(),
        lName: z.string().min(3).max(20).trim().optional(),
        gender: z.enum(user_enum_js_1.GenderEnum).optional(),
        phone: z.string().optional(),
    })
        .refine((val) => Object.keys(val).length > 0, {
        message: "at least one field is required",
    }),
};
exports.searchUsersSchema = {
    query: z.strictObject({
        q: z.string().trim().min(1).max(50),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
};
exports.updatePrivacySchema = {
    body: z.strictObject({
        isPrivate: z.boolean(),
    }),
};
exports.updatePasswordSchema = {
    body: z
        .strictObject({
        oldPassword: z.string().min(1),
        newPassword: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/),
        cPassword: z.string(),
    })
        .refine((val) => val.newPassword === val.cPassword, {
        message: "password and confirm password must be the same",
        path: ["cPassword"],
    })
        .refine((val) => val.oldPassword !== val.newPassword, {
        message: "new password must be different from old password",
        path: ["newPassword"],
    }),
};
