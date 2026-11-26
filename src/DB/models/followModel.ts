import mongoose, { Types } from "mongoose";
import { FollowStatusEnum } from "../../common/enum/user.enum.js";

export interface IFollow {
  follower: Types.ObjectId;
  following: Types.ObjectId;
  status: FollowStatusEnum;
}

const followSchema = new mongoose.Schema<IFollow>(
  {
    follower: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    following: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: Object.values(FollowStatusEnum),
      default: FollowStatusEnum.accepted,
    },
  },
  { timestamps: true }
);

followSchema.index({ follower: 1, following: 1 }, { unique: true });

const followModel = mongoose.model<IFollow>("Follow", followSchema);
export default followModel;