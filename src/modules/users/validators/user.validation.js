
import { z } from "zod";

const addressSchema = z.object({
  addressLine1: z.string().trim().max(200).optional(),
  addressLine2: z.string().trim().max(200).optional(),
  landmark: z.string().trim().max(150).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  pincode: z.string().trim()
    .regex(/^\d{6}$/, "Enter a valid 6-digit Indian pincode.")
    .optional(),
  country: z.string().trim().max(100).optional(),
}).strict();

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(50).optional(),
  middleName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().min(1).max(50).optional(),

  email: z.string().trim().email().max(150)
    .transform(value => value.toLowerCase())
    .optional(),

  gender: z.enum([
    "MALE",
    "FEMALE",
    "OTHER",
    "PREFER_NOT_TO_SAY",
  ]).optional(),

  dateOfBirth: z.coerce.date().max(new Date()).optional(),

  alternateMobile: z.string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number.")
    .optional(),

  address: addressSchema.optional(),
})
.strict()
.refine(
  data => Object.keys(data).length > 0,
  "Provide at least one field to update."
);
