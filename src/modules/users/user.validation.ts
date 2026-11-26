import * as z from "zod";
import { Types } from "mongoose";
import { GenderEnum } from "../../common/enum/user.enum.js";

export const getUserProfileSchema = {
  params: z.strictObject({
    userId: z.string().refine((val) => Types.ObjectId.isValid(val), "invalid user id"),
  }),
};

export const updateProfileSchema = {
  body: z
    .strictObject({
      fName: z.string().min(3).max(20).trim().optional(),
      lName: z.string().min(3).max(20).trim().optional(),
      gender: z.enum(GenderEnum).optional(),
      phone: z.string().optional(),
    })
    .refine((val) => Object.keys(val).length > 0, {
      message: "at least one field is required",
    }),
};

export const searchUsersSchema = {
  query: z.strictObject({
    q: z.string().trim().min(1).max(50),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
};
export const updatePrivacySchema = {
  body: z.strictObject({
    isPrivate: z.boolean(),
  }),
};

export const updatePasswordSchema = {
  body: z
    .strictObject({
      oldPassword: z.string().min(1),
      newPassword: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/),
      cPassword: z.string(),
    })
    .refine((val) => val.newPassword === val.cPassword, {
      message: "password and confirm password must be the same",
      path: ["cPassword"],
    })
    .refine((val) => val.oldPassword !== val.newPassword, {
      message: "new password must be different from old password",
      path: ["newPassword"],
    }),
};

export type UpdatePrivacyDto = z.infer<typeof updatePrivacySchema.body>;
export type UpdatePasswordDto = z.infer<typeof updatePasswordSchema.body>;
export type SearchUsersDto = z.infer<typeof searchUsersSchema.query>;
export type GetUserProfileDto = z.infer<typeof getUserProfileSchema.params>;
export type UpdateProfileDto = z.infer<typeof updateProfileSchema.body>;