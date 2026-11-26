"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const user_enum_js_1 = require("../../common/enum/user.enum.js");
const followSchema = new mongoose_1.default.Schema({
    follower: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
    following: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
        type: String,
        enum: Object.values(user_enum_js_1.FollowStatusEnum),
        default: user_enum_js_1.FollowStatusEnum.accepted,
    },
}, { timestamps: true });
followSchema.index({ follower: 1, following: 1 }, { unique: true });
const followModel = mongoose_1.default.model("Follow", followSchema);
exports.default = followModel;
