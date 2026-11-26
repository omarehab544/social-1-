import * as z from "zod";
import { GenderEnum } from "../../common/enum/user.enum.js";

export const signUpSchema = {
  body: z
    .strictObject({
      fName: z.string().min(3).max(20).trim(),
      lName: z.string().min(3).max(20).trim(),
      email: z.string().email(),
      password: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/),
      cPassword: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/),
      gender: z.enum(GenderEnum).optional(),
      phone: z.string(),
    })
    .refine(
      (val) => {
        return val.password === val.cPassword;
      },
      {
        message: "password and confirm password must be the same",
        path: ["cPassword"],
      }
    ),
};

export const confirmEmailSchema = {
  body: z.strictObject({
    email: z.string().email(),
    otp: z.string().regex(/^\d{6}$/),
  }),
};

export const resendOtpSchema = {
  body: z.strictObject({
    email: z.string().email(),
  }),
};

export const signInSchema = {
  body: z.strictObject({
    email: z.string().email(),
    password: z.string().min(1),
  }),
};

export const refreshTokenSchema = {
  body: z.strictObject({
    refresh_token: z.string(),
  }),
};

export const forgetPasswordSchema = {
  body: z.strictObject({
    email: z.string().email(),
  }),
};

export const resetPasswordSchema = {
  body: z
    .strictObject({
      email: z.string().email(),
      otp: z.string().regex(/^\d{6}$/),
      password: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/),
      cPassword: z.string(),
    })
    .refine((val) => val.password === val.cPassword, {
      message: "password and confirm password must be the same",
      path: ["cPassword"],
    }),
};

export const signInWithGoogleSchema = {
  body: z.strictObject({
    idToken: z.string(),
  }),
};



export type SignUpDto = z.infer<typeof signUpSchema.body>;
export type ConfirmEmailDto = z.infer<typeof confirmEmailSchema.body>;
export type ResendOtpDto = z.infer<typeof resendOtpSchema.body>;
export type SignInDto = z.infer<typeof signInSchema.body>;
export type RefreshTokenDto = z.infer<typeof refreshTokenSchema.body>;
export type ForgetPasswordDto = z.infer<typeof forgetPasswordSchema.body>;
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema.body>;
export type SignInWithGoogleDto = z.infer<typeof signInWithGoogleSchema.body>;