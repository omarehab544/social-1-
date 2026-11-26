import { Router } from "express";
import US from "./user.service.js";
import { Validation } from "../../common/middleware/validation.js";
import { authentication } from "../../common/middleware/authentication.js";
import {
  getUserProfileSchema,
  searchUsersSchema,
  updatePasswordSchema,
  updatePrivacySchema,
  updateProfileSchema,
} from "./user.validation.js";

const userRouter = Router();

userRouter.get("/profile", authentication, US.getMyProfile);
userRouter.patch("/profile", authentication, Validation(updateProfileSchema), US.updateProfile);

userRouter.patch("/settings/privacy", authentication, Validation(updatePrivacySchema), US.updatePrivacy);
userRouter.patch("/settings/password", authentication, Validation(updatePasswordSchema), US.updatePassword);

userRouter.get("/search", authentication, Validation(searchUsersSchema), US.searchUsers);
userRouter.get("/suggestions", authentication, US.suggestions);

userRouter.get("/follow-requests", authentication, US.getFollowRequests);
userRouter.patch("/follow-requests/:userId/accept", authentication, Validation(getUserProfileSchema), US.acceptFollowRequest);
userRouter.delete("/follow-requests/:userId/reject", authentication, Validation(getUserProfileSchema), US.rejectFollowRequest);

userRouter.post("/:userId/follow", authentication, Validation(getUserProfileSchema), US.follow);
userRouter.delete("/:userId/follow", authentication, Validation(getUserProfileSchema), US.unfollow);
userRouter.get("/:userId/followers", authentication, Validation(getUserProfileSchema), US.getFollowers);
userRouter.get("/:userId/following", authentication, Validation(getUserProfileSchema), US.getFollowing);

userRouter.get("/:userId", Validation(getUserProfileSchema), US.getUserProfile);

export default userRouter;