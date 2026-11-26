import type { Request, Response } from "express";
import type { Model } from "mongoose";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import userModel, { type IUser } from "../../DB/models/userModel.js";
import { CompareHash, Hash } from "../../common/middleware/security/hash.js";
import { Encrypt } from "../../common/middleware/security/encrypt.js";
import { generateOtp } from "../../common/service/sendEmail.js";
import { emailTemplate } from "../../common/utils/email.template.js";
import { eventEmitter } from "../../common/utils/event.js";
import { deleteKey, getValue, setValue, ttl } from "../../DB/services/redis.service.js";
import { sendEmailOtp } from "./auth.helper.js";
import type {
  ConfirmEmailDto,
  ForgetPasswordDto,
  RefreshTokenDto,
  ResendOtpDto,
  ResetPasswordDto,
  SignInDto,
  SignInWithGoogleDto,
  SignUpDto,
} from "./auth.validation.js";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { ACCESS_TOKEN_SECRET, GOOGLE_CLIENT_ID, REFRESH_TOKEN_SECRET } from "../../config/config.service.js";

const ACCESS_EXPIRES_IN = 15 * 60;
const REFRESH_EXPIRES_IN = 7 * 24 * 60 * 60;

const googleClient = new OAuth2Client();

class AuthService {
  private readonly _userModel = userModel as Model<IUser>;

  //===============================signUp==========================================

  signUp = async (req: Request, res: Response) => {
    const { fName, lName, email, password, gender, phone }: SignUpDto = req.body;

    if (await this._userModel.findOne({ email })) {
      throw new AppError("email already exist", 409);
    }

    const user = await this._userModel.create({
      fName,
      lName,
      email,
      password: await Hash(password),
      isConfirmed: false,
      ...(gender && { gender }),
      ...(phone && { phone: Encrypt(phone) }),
    });

    const otp = generateOtp();

    await setValue({ key: `otp::${email}`, value: await Hash(otp), ttl: 2 * 60 });
    await setValue({ key: `otp::max::${email}`, value: 1, ttl: 5 * 60 });

    eventEmitter.emit("send-email", {
      to: email,
      subject: "Confirm Email",
      html: emailTemplate(otp),
    });

    res.status(201).json({ message: "done", user: { _id: user._id, fName, lName, email } });
  };

  //===============================signIn==========================================

  signIn = async (req: Request, res: Response) => {
    const { email, password }: SignInDto = req.body;

    const user = await this._userModel.findOne({ email });
    if (!user || !(await CompareHash(password, user.password))) {
      throw new AppError("invalid email or password", 401);
    }

    if (!user.isConfirmed) throw new AppError("please confirm your email first", 403);

    const tokenId = randomUUID();

    const access_token = jwt.sign({ id: user._id, email: user.email }, ACCESS_TOKEN_SECRET, {
      expiresIn: ACCESS_EXPIRES_IN,
      jwtid: tokenId,
    });

    const refresh_token = jwt.sign({ id: user._id, email: user.email }, REFRESH_TOKEN_SECRET, {
      expiresIn: REFRESH_EXPIRES_IN,
      jwtid: tokenId,
    });

    res.status(200).json({ message: "done", access_token, refresh_token });
  };

  //===============================confirmEmail==========================================

  confirmEmail = async (req: Request, res: Response) => {
    const { email, otp }: ConfirmEmailDto = req.body;

    const otpValue = await getValue(`otp::${email}`);
    if (!otpValue) throw new AppError("otp expired", 400);

    if (!(await CompareHash(otp, otpValue))) throw new AppError("Invalid otp", 400);

    const user = await this._userModel.findOneAndUpdate(
      { email, isConfirmed: false },
      { isConfirmed: true },
      { new: true }
    );
    if (!user) throw new AppError("user not exist or already confirmed", 400);

    await deleteKey(`otp::${email}`, `otp::max::${email}`);

    res.status(200).json({ message: "email confirmed" });
  };

  //===============================reSendOtp==========================================

  reSendOtp = async (req: Request, res: Response) => {
    const { email }: ResendOtpDto = req.body;
    await sendEmailOtp({ email, isConfirmed: false });
    res.status(200).json({ message: "otp sent" });
  };

  //===============================refreshToken==========================================

  refreshToken = async (req: Request, res: Response) => {
    const { refresh_token }: RefreshTokenDto = req.body;

    let decode: JwtPayload;
    try {
      decode = jwt.verify(refresh_token, REFRESH_TOKEN_SECRET) as JwtPayload;
    } catch {
      throw new AppError("invalid or expired refresh token", 401);
    }

    const user = await this._userModel.findById(decode.id);
    if (!user || !user.isConfirmed) throw new AppError("user not exist", 401);

    if ((await ttl(`revoke_token::${user._id}::${decode.jti}`)) > 0) {
      throw new AppError("revoked token, you should login again", 401);
    }

    const logoutAllAt = Number(await getValue(`logout_all::${user._id}`)) || 0;
    if (decode.iat! < logoutAllAt) throw new AppError("session expired, you should login again", 401);

    await setValue({
      key: `revoke_token::${user._id}::${decode.jti}`,
      value: 1,
      ttl: decode.exp! - Math.floor(Date.now() / 1000),
    });

    const tokenId = randomUUID();

    const access_token = jwt.sign({ id: user._id, email: user.email }, ACCESS_TOKEN_SECRET, {
      expiresIn: ACCESS_EXPIRES_IN,
      jwtid: tokenId,
    });

    const new_refresh_token = jwt.sign({ id: user._id, email: user.email }, REFRESH_TOKEN_SECRET, {
      expiresIn: REFRESH_EXPIRES_IN,
      jwtid: tokenId,
    });

    res.status(200).json({ message: "done", access_token, refresh_token: new_refresh_token });
  };

  //===============================logout==========================================

  logout = async (req: Request, res: Response) => {
    const { flag } = req.query;
    const user = req.user!;
    const decode = req.decode!;

    if (flag === "all") {
      await setValue({
        key: `logout_all::${user._id}`,
        value: Math.floor(Date.now() / 1000),
        ttl: REFRESH_EXPIRES_IN,
      });
    } else {
      await setValue({
        key: `revoke_token::${user._id}::${decode.jti}`,
        value: 1,
        ttl: REFRESH_EXPIRES_IN,
      });
    }

    res.status(200).json({ message: "logged out" });
  };

  //===============================forgetPassword==========================================

  forgetPassword = async (req: Request, res: Response) => {
    const { email }: ForgetPasswordDto = req.body;
    await sendEmailOtp({ email, isConfirmed: true, subject: "Forget Password" });
    res.status(200).json({ message: "otp sent" });
  };

  //===============================resetPassword==========================================

  resetPassword = async (req: Request, res: Response) => {
    const { email, otp, password }: ResetPasswordDto = req.body;

    const otpValue = await getValue(`otp::${email}`);
    if (!otpValue) throw new AppError("otp expired", 400);

    if (!(await CompareHash(otp, otpValue))) throw new AppError("Invalid otp", 400);

    const user = await this._userModel.findOneAndUpdate(
      { email, isConfirmed: true },
      { password: await Hash(password) }
    );
    if (!user) throw new AppError("user not exist", 404);

    await setValue({
      key: `logout_all::${user._id}`,
      value: Math.floor(Date.now() / 1000),
      ttl: REFRESH_EXPIRES_IN,
    });

    await deleteKey(`otp::${email}`, `otp::max::${email}`);

    res.status(200).json({ message: "password reset successfully" });
  };

  //===============================signInWithGoogle==========================================

  signInWithGoogle = async (req: Request, res: Response) => {
    const { idToken }: SignInWithGoogleDto = req.body;

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID });
      payload = ticket.getPayload();
    } catch {
      throw new AppError("invalid google token", 401);
    }

    if (!payload?.email || !payload.email_verified) {
      throw new AppError("google account email not verified", 400);
    }

    const email = payload.email.toLowerCase();

    let user = await this._userModel.findOne({ email });

    if (!user) {
      user = await this._userModel.create({
        fName: payload.given_name ?? "User",
        lName: payload.family_name ?? "User",
        email,
        password: await Hash(randomUUID()),
        isConfirmed: true,
        ...(payload.picture && { profileImage: payload.picture }),
      });
    } else if (!user.isConfirmed) {
      user.isConfirmed = true;
      await user.save();
    }

    const tokenId = randomUUID();

    const access_token = jwt.sign({ id: user._id, email: user.email }, ACCESS_TOKEN_SECRET, {
      expiresIn: ACCESS_EXPIRES_IN,
      jwtid: tokenId,
    });

    const refresh_token = jwt.sign({ id: user._id, email: user.email }, REFRESH_TOKEN_SECRET, {
      expiresIn: REFRESH_EXPIRES_IN,
      jwtid: tokenId,
    });

    res.status(200).json({ message: "done", access_token, refresh_token });
  };
}

export default new AuthService();