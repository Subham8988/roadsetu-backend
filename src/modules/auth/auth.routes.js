
import { Router } from "express";

import {
  sendRegistrationOtpController,
  verifyRegistrationOtpController,
  setPasswordController,
  loginController,
  sendForgotPasswordOtpController,
  verifyForgotPasswordOtpController,
  resetPasswordController,
  refreshTokenController,
  logoutController,
} from "./auth.controller.js";

import {
  sendRegistrationOtpSchema,
  verifyRegistrationOtpSchema,
  setPasswordSchema,
  loginSchema,
  sendForgotPasswordOtpSchema,
  verifyForgotPasswordOtpSchema,
  resetPasswordSchema,
  refreshTokenSchema,
  logoutSchema,
} from "./validators/auth.validation.js";

import {
  verifyRegistrationTokenMiddleware,
  verifyAccessTokenMiddleware,
  verifyPasswordResetTokenMiddleware,
} from "../../middlewares/auth.middleware.js";

const router = Router();

const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      data: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.body = result.data;
  next();
};

// REGISTRATION
router.post("/register/send-otp",
  validateBody(sendRegistrationOtpSchema),
  sendRegistrationOtpController
);

router.post("/register/verify-otp",
  validateBody(verifyRegistrationOtpSchema),
  verifyRegistrationOtpController
);

router.post("/register/set-password",
  verifyRegistrationTokenMiddleware,
  validateBody(setPasswordSchema),
  setPasswordController
);

// LOGIN
router.post("/login",
  validateBody(loginSchema),
  loginController
);

// FORGOT PASSWORD
router.post("/password/forgot/send-otp",
  validateBody(sendForgotPasswordOtpSchema),
  sendForgotPasswordOtpController
);

router.post("/password/forgot/verify-otp",
  validateBody(verifyForgotPasswordOtpSchema),
  verifyForgotPasswordOtpController
);

router.post("/password/forgot/reset",
  verifyPasswordResetTokenMiddleware,
  validateBody(resetPasswordSchema),
  resetPasswordController
);

// REFRESH TOKEN
router.post("/refresh-token",
  validateBody(refreshTokenSchema),
  refreshTokenController
);

// LOGOUT
router.post("/logout",
  verifyAccessTokenMiddleware,
  validateBody(logoutSchema),
  logoutController
);

export default router;
