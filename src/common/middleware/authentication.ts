import type { NextFunction, Request, Response } from "express";
import type { HydratedDocument, Model } from "mongoose";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET } from "../../config/config.service.js";
import userModel, { type IUser } from "../../DB/models/userModel.js";
import { getValue, ttl } from "../../DB/services/redis.service.js";
import { AppError } from "../utils/globalErrorHandling.js";

declare global {
  namespace Express {
    interface Request {
      user?: HydratedDocument<IUser>;
      decode?: JwtPayload;
    }
  }
}

const UserModel = userModel as Model<IUser>;

export const authentication = async (req: Request, res: Response, next: NextFunction) => {
  const { authorization } = req.headers;

  if (!authorization?.startsWith("Bearer ")) {
    throw new AppError("token not exist", 401);
  }

  const token = authorization.split(" ")[1]!;

  let decode: JwtPayload;
  try {
    decode = jwt.verify(token, ACCESS_TOKEN_SECRET) as JwtPayload;
  } catch {
    throw new AppError("invalid or expired token", 401);
  }

  if (!decode?.id) throw new AppError("invalid token", 401);

  const user = await UserModel.findById(decode.id);
  if (!user) throw new AppError("user not exist", 401);

  if (!user.isConfirmed) throw new AppError("user not confirmed yet", 403);

  if ((await ttl(`revoke_token::${user._id}::${decode.jti}`)) > 0) {
    throw new AppError("revoked token, you should login again", 401);
  }

  const logoutAllAt = Number(await getValue(`logout_all::${user._id}`)) || 0;
  if (decode.iat! < logoutAllAt) throw new AppError("session expired, you should login again", 401);

  req.user = user;
  req.decode = decode;
  next();
};