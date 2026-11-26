import nodemailer from "nodemailer";
import { randomInt } from "node:crypto";
import { EMAIL, EMAIL_PASSWORD } from "../../config/config.service.js";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: EMAIL, pass: EMAIL_PASSWORD },
});

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export const sendEmail = async ({ to, subject, html }: SendEmailOptions) => {
  const info = await transporter.sendMail({ from: `"Social App" <${EMAIL}>`, to, subject, html });
  return info.accepted.length > 0;
};

export const generateOtp = () => randomInt(100000, 1000000).toString();