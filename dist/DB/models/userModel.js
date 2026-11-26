"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const user_enum_js_1 = require("../../common/enum/user.enum.js");
const userScheme = new mongoose_1.default.Schema({
    fName: { type: String, trim: true, minLength: 3, maxLength: 20, required: true },
    lName: { type: String, trim: true, minLength: 3, maxLength: 20, required: true },
    email: { type: String, trim: true, unique: true, required: true },
    password: { type: String, trim: true, required: true },
    gender: { type: String, enum: [user_enum_js_1.GenderEnum.female, user_enum_js_1.GenderEnum.male], default: user_enum_js_1.GenderEnum.male },
    role: { type: String, enum: [user_enum_js_1.RoleEnum.user, user_enum_js_1.RoleEnum.admin], default: user_enum_js_1.RoleEnum.user },
    phone: String,
    profileImage: String,
    isConfirmed: Boolean,
    isPrivate: { type: Boolean, default: false },
}, {
    timestamps: true,
    strictQuery: true
});
const userModel = mongoose_1.default.models.User || mongoose_1.default.model("User", userScheme);
exports.default = userModel;
