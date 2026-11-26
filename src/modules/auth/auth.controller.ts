import { Router } from "express";
import AS from "./auth.service.js";
import { Validation } from "../../common/middleware/validation.js";
import { authentication } from "../../common/middleware/authentication.js";
import {
  confirmEmailSchema,
  forgetPasswordSchema,
  refreshTokenSchema,
  resendOtpSchema,
  resetPasswordSchema,
  signInSchema,
  signInWithGoogleSchema,
  signUpSchema,
} from "./auth.validation.js";

const authRouter = Router();

authRouter.post("/signup", Validation(signUpSchema), AS.signUp);
authRouter.patch("/confirmEmail", Validation(confirmEmailSchema), AS.confirmEmail);
authRouter.patch("/resendOtp", Validation(resendOtpSchema), AS.reSendOtp);
authRouter.post("/signin", Validation(signInSchema), AS.signIn);
authRouter.post("/signin/google", Validation(signInWithGoogleSchema), AS.signInWithGoogle);
authRouter.post("/refresh-token", Validation(refreshTokenSchema), AS.refreshToken);
authRouter.patch("/logout", authentication, AS.logout);
authRouter.patch("/forgetPassword", Validation(forgetPasswordSchema), AS.forgetPassword);
authRouter.patch("/resetPassword", Validation(resetPasswordSchema), AS.resetPassword);

export default authRouter;