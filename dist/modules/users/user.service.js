"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const globalErrorHandling_js_1 = require("../../common/utils/globalErrorHandling.js");
const userModel_js_1 = __importDefault(require("../../DB/models/userModel.js"));
const followModel_js_1 = __importDefault(require("../../DB/models/followModel.js"));
const user_enum_js_1 = require("../../common/enum/user.enum.js");
const encrypt_js_1 = require("../../common/middleware/security/encrypt.js");
const hash_js_1 = require("../../common/middleware/security/hash.js");
const redis_service_js_1 = require("../../DB/services/redis.service.js");
const REFRESH_EXPIRES_IN = 7 * 24 * 60 * 60;
class UserService {
    _userModel = userModel_js_1.default;
    _followModel = followModel_js_1.default;
    canView = async (viewerId, target) => {
        if (!target.isPrivate || viewerId.equals(target._id))
            return true;
        const follow = await this._followModel.exists({
            follower: viewerId,
            following: target._id,
            status: user_enum_js_1.FollowStatusEnum.accepted,
        });
        return !!follow;
    };
    //===============================getMyProfile==========================================
    getMyProfile = async (req, res) => {
        const user = req.user;
        res.status(200).json({
            message: "done",
            user: {
                _id: user._id,
                fName: user.fName,
                lName: user.lName,
                email: user.email,
                gender: user.gender,
                phone: user.phone ? (0, encrypt_js_1.Decrypt)(user.phone) : undefined,
                profileImage: user.profileImage,
                isPrivate: !!user.isPrivate,
            },
        });
    };
    //===============================updateProfile==========================================
    updateProfile = async (req, res) => {
        const { fName, lName, gender, phone } = req.body;
        const user = await this._userModel.findByIdAndUpdate(req.user._id, {
            ...(fName && { fName }),
            ...(lName && { lName }),
            ...(gender && { gender }),
            ...(phone && { phone: (0, encrypt_js_1.Encrypt)(phone) }),
        }, { new: true, runValidators: true });
        if (!user)
            throw new globalErrorHandling_js_1.AppError("user not exist", 404);
        res.status(200).json({
            message: "profile updated",
            user: {
                _id: user._id,
                fName: user.fName,
                lName: user.lName,
                email: user.email,
                gender: user.gender,
                phone: user.phone ? (0, encrypt_js_1.Decrypt)(user.phone) : undefined,
                profileImage: user.profileImage,
                isPrivate: !!user.isPrivate,
            },
        });
    };
    //===============================getUserProfile==========================================
    getUserProfile = async (req, res) => {
        const { userId } = req.params;
        const user = await this._userModel
            .findOne({ _id: userId, isConfirmed: true })
            .select("fName lName gender profileImage isPrivate");
        if (!user)
            throw new globalErrorHandling_js_1.AppError("user not exist", 404);
        res.status(200).json({ message: "done", user });
    };
    //===============================follow==========================================
    follow = async (req, res) => {
        const { userId } = req.params;
        const me = req.user;
        if (me._id.equals(userId))
            throw new globalErrorHandling_js_1.AppError("you can't follow yourself", 400);
        const target = await this._userModel.findOne({ _id: userId, isConfirmed: true });
        if (!target)
            throw new globalErrorHandling_js_1.AppError("user not exist", 404);
        const alreadyFollow = await this._followModel.findOne({ follower: me._id, following: target._id });
        if (alreadyFollow) {
            throw new globalErrorHandling_js_1.AppError(alreadyFollow.status === user_enum_js_1.FollowStatusEnum.pending
                ? "follow request already sent"
                : "you already follow this user", 409);
        }
        const status = target.isPrivate ? user_enum_js_1.FollowStatusEnum.pending : user_enum_js_1.FollowStatusEnum.accepted;
        await this._followModel.create({ follower: me._id, following: target._id, status });
        res.status(201).json({
            message: status === user_enum_js_1.FollowStatusEnum.pending ? "follow request sent" : "followed",
        });
    };
    //===============================unfollow==========================================
    unfollow = async (req, res) => {
        const { userId } = req.params;
        const me = req.user;
        const deleted = await this._followModel.findOneAndDelete({ follower: me._id, following: userId });
        if (!deleted)
            throw new globalErrorHandling_js_1.AppError("you don't follow this user", 404);
        res.status(200).json({ message: "unfollowed" });
    };
    //===============================getFollowers==========================================
    getFollowers = async (req, res) => {
        const { userId } = req.params;
        const target = await this._userModel.findOne({ _id: userId, isConfirmed: true }).select("isPrivate");
        if (!target)
            throw new globalErrorHandling_js_1.AppError("user not exist", 404);
        if (!(await this.canView(req.user._id, target)))
            throw new globalErrorHandling_js_1.AppError("this account is private", 403);
        const followers = await this._followModel
            .find({ following: userId, status: user_enum_js_1.FollowStatusEnum.accepted })
            .populate("follower", "fName lName profileImage");
        res.status(200).json({
            message: "done",
            count: followers.length,
            followers: followers.map((f) => f.follower),
        });
    };
    //===============================getFollowing==========================================
    getFollowing = async (req, res) => {
        const { userId } = req.params;
        const target = await this._userModel.findOne({ _id: userId, isConfirmed: true }).select("isPrivate");
        if (!target)
            throw new globalErrorHandling_js_1.AppError("user not exist", 404);
        if (!(await this.canView(req.user._id, target)))
            throw new globalErrorHandling_js_1.AppError("this account is private", 403);
        const following = await this._followModel
            .find({ follower: userId, status: user_enum_js_1.FollowStatusEnum.accepted })
            .populate("following", "fName lName profileImage");
        res.status(200).json({
            message: "done",
            count: following.length,
            following: following.map((f) => f.following),
        });
    };
    //===============================searchUsers==========================================
    searchUsers = async (req, res) => {
        const { q, page, limit } = req.query;
        const me = req.user;
        const safeQuery = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(safeQuery, "i");
        const filter = {
            _id: { $ne: me._id },
            isConfirmed: true,
            $or: [{ fName: regex }, { lName: regex }],
        };
        const [users, total] = await Promise.all([
            this._userModel
                .find(filter)
                .select("fName lName profileImage")
                .skip((page - 1) * limit)
                .limit(limit),
            this._userModel.countDocuments(filter),
        ]);
        res.status(200).json({
            message: "done",
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            users,
        });
    };
    //===============================suggestions==========================================
    suggestions = async (req, res) => {
        const me = req.user;
        const LIMIT = 10;
        const myFollowing = await this._followModel.find({ follower: me._id }).distinct("following");
        const exclude = [me._id, ...myFollowing];
        const friendsOfFriends = await this._followModel
            .find({
            follower: { $in: myFollowing },
            following: { $nin: exclude },
            status: user_enum_js_1.FollowStatusEnum.accepted,
        })
            .distinct("following");
        const suggested = await this._userModel
            .find({ _id: { $in: friendsOfFriends }, isConfirmed: true })
            .select("fName lName profileImage")
            .limit(LIMIT);
        if (suggested.length < LIMIT) {
            const more = await this._userModel
                .find({ _id: { $nin: [...exclude, ...friendsOfFriends] }, isConfirmed: true })
                .select("fName lName profileImage")
                .sort({ createdAt: -1 })
                .limit(LIMIT - suggested.length);
            suggested.push(...more);
        }
        res.status(200).json({ message: "done", users: suggested });
    };
    //===============================updatePrivacy==========================================
    updatePrivacy = async (req, res) => {
        const { isPrivate } = req.body;
        const me = req.user;
        await this._userModel.updateOne({ _id: me._id }, { isPrivate });
        if (!isPrivate) {
            await this._followModel.updateMany({ following: me._id, status: user_enum_js_1.FollowStatusEnum.pending }, { status: user_enum_js_1.FollowStatusEnum.accepted });
        }
        res.status(200).json({ message: `account is now ${isPrivate ? "private" : "public"}` });
    };
    //===============================updatePassword==========================================
    updatePassword = async (req, res) => {
        const { oldPassword, newPassword } = req.body;
        const me = req.user;
        if (!(await (0, hash_js_1.CompareHash)(oldPassword, me.password)))
            throw new globalErrorHandling_js_1.AppError("invalid old password", 400);
        me.password = await (0, hash_js_1.Hash)(newPassword);
        await me.save();
        await (0, redis_service_js_1.setValue)({
            key: `logout_all::${me._id}`,
            value: Math.floor(Date.now() / 1000),
            ttl: REFRESH_EXPIRES_IN,
        });
        res.status(200).json({ message: "password updated, please login again" });
    };
    //===============================getFollowRequests==========================================
    getFollowRequests = async (req, res) => {
        const me = req.user;
        const requests = await this._followModel
            .find({ following: me._id, status: user_enum_js_1.FollowStatusEnum.pending })
            .populate("follower", "fName lName profileImage");
        res.status(200).json({
            message: "done",
            count: requests.length,
            requests: requests.map((r) => r.follower),
        });
    };
    //===============================acceptFollowRequest==========================================
    acceptFollowRequest = async (req, res) => {
        const { userId } = req.params;
        const me = req.user;
        const request = await this._followModel.findOneAndUpdate({ follower: userId, following: me._id, status: user_enum_js_1.FollowStatusEnum.pending }, { status: user_enum_js_1.FollowStatusEnum.accepted });
        if (!request)
            throw new globalErrorHandling_js_1.AppError("follow request not exist", 404);
        res.status(200).json({ message: "follow request accepted" });
    };
    //===============================rejectFollowRequest==========================================
    rejectFollowRequest = async (req, res) => {
        const { userId } = req.params;
        const me = req.user;
        const request = await this._followModel.findOneAndDelete({
            follower: userId,
            following: me._id,
            status: user_enum_js_1.FollowStatusEnum.pending,
        });
        if (!request)
            throw new globalErrorHandling_js_1.AppError("follow request not exist", 404);
        res.status(200).json({ message: "follow request rejected" });
    };
}
exports.default = new UserService();
