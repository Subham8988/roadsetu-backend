
import { z } from "zod";

export const sendRegistrationOtpSchema = z.object({
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
}).strict();

export const verifyRegistrationOtpSchema = z.object({
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),

  otp: z
    .string()
    .regex(/^\d{6}$/, "OTP must contain exactly 6 digits."),
}).strict();



export const setPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(72, "Password cannot exceed 72 characters.")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
    .regex(/[0-9]/, "Password must contain at least one number.")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character.")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Password is too long for the selected hashing algorithm."
    ),

  confirmPassword: z.string(),
})
.strict()
.refine(
  (data) => data.password === data.confirmPassword,
  {
    message: "Password and confirm password do not match.",
    path: ["confirmPassword"],
  }
);



export const loginSchema = z.object({
  mobile: z.string().trim().regex(
    /^[6-9]\d{9}$/,
    "Enter a valid 10-digit Indian mobile number."
  ),
  password: z.string().min(1).max(72),
}).strict();

export const sendForgotPasswordOtpSchema = z.object({
  mobile: z.string().trim().regex(
    /^[6-9]\d{9}$/,
    "Enter a valid 10-digit Indian mobile number."
  ),
}).strict();

export const verifyForgotPasswordOtpSchema = z.object({
  mobile: z.string().trim().regex(
    /^[6-9]\d{9}$/,
    "Enter a valid 10-digit Indian mobile number."
  ),
  otp: z.string().regex(/^\d{6}$/, "OTP must contain exactly 6 digits."),
}).strict();

export const resetPasswordSchema = z.object({
  password: z.string()
    .min(8, "Password must contain at least 8 characters.")
    .max(72, "Password cannot exceed 72 characters.")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
    .regex(/[0-9]/, "Password must contain at least one number.")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character.")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Password is too long."
    ),
  confirmPassword: z.string(),
}).strict().refine(
  (data) => data.password === data.confirmPassword,
  {
    message: "Password and confirm password do not match.",
    path: ["confirmPassword"],
  }
);

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required."),
}).strict();

export const logoutSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required."),
}).strict();

