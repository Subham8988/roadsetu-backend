
import { Router } from "express";

import {
  getUserProfileController,
  updateUserProfileController,
} from "./user.controller.js";

import {
  updateProfileSchema,
} from "./validators/user.validation.js";

import {
  verifyAccessTokenMiddleware,
} from "../../middlewares/auth.middleware.js";

const router = Router();

const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      data: result.error.issues.map(issue => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.body = result.data;
  next();
};

// GET MY PROFILE
router.get(
  "/me",
  verifyAccessTokenMiddleware,
  getUserProfileController
);

// UPDATE MY PROFILE
router.patch(
  "/profile",
  verifyAccessTokenMiddleware,
  validateBody(updateProfileSchema),
  updateUserProfileController
);

export default router;
