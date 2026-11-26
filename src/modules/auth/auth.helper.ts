import { Hash } from "../../common/middleware/security/hash.js";
import { generateOtp } from "../../common/service/sendEmail.js";
import { emailTemplate } from "../../common/utils/email.template.js";
import { eventEmitter } from "../../common/utils/event.js";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import userModel from "../../DB/models/userModel.js";
import { getValue, incrWithTtl, setValue, ttl } from "../../DB/services/redis.service.js";


export const sendEmailOtp = async ({
  email,
  isConfirmed,
  subject = "Confirm Email",
}: {
  email: string;
  isConfirmed: boolean;
  subject?: string;
}) => {
  const isBlocked = await ttl(`otp::block::${email}`);
  if (isBlocked > 0) throw new AppError(`you are blocked, you can resend otp after ${isBlocked} seconds`, 429);

  const ttlOtp = await ttl(`otp::${email}`);
  if (ttlOtp > 0) throw new AppError(`you can resend otp after ${ttlOtp} seconds`, 429);

  const maxOtp = Number(await getValue(`otp::max::${email}`)) || 0;
  if (maxOtp >= 3) {
    await setValue({ key: `otp::block::${email}`, value: 1, ttl: 5 * 60 });
    throw new AppError("you have exceeded the maximum number of tries", 429);
  }

  const user = await userModel.findOne({ email, isConfirmed } as any)
  if (!user) throw new AppError("email not exist or already confirmed", 404);

  const otp = generateOtp();
  await setValue({ key: `otp::${email}`, value: await Hash(otp), ttl: 10 * 60 });

  eventEmitter.emit("send-email", { to: email, subject, html: emailTemplate(otp) });

  await incrWithTtl({ key: `otp::max::${email}`, ttl: 5 * 60 });
};