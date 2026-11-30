
import {
  verifyRegistrationToken,
  verifyAccessToken,
  verifyPasswordResetToken,
} from "../modules/auth/services/token.service.js";

import User from "../modules/users/models/user.model.js";

const unauthorized = (res, message = "Unauthorized access.") => {
  return res.status(401).json({
    success: false,
    message,
    data: null,
  });
};

// REGISTRATION TOKEN
export const verifyRegistrationTokenMiddleware = (
  req,
  res,
  next
) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return unauthorized(res, "Registration token is required.");
    }

    const token = authorization.slice(7).trim();
    const decoded = verifyRegistrationToken(token);

    if (
      decoded.purpose !== "REGISTRATION" ||
      !decoded.sub ||
      !decoded.mobile
    ) {
      return unauthorized(res, "Invalid registration token.");
    }

    req.registrationUser = {
      userId: decoded.sub,
      mobile: decoded.mobile,
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return unauthorized(
        res,
        "Registration session expired. Please verify your mobile number again."
      );
    }

    return unauthorized(res, "Invalid or expired registration token.");
  }
};

// ACCESS TOKEN
export const verifyAccessTokenMiddleware = async (
  req,
  res,
  next
) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return unauthorized(res, "Access token is required.");
    }

    const token = authorization.slice(7).trim();
    const decoded = verifyAccessToken(token);

    if (
      decoded.purpose !== "ACCESS" ||
      !decoded.sub ||
      !decoded.role
    ) {
      return unauthorized(res, "Invalid access token.");
    }

    const user = await User.findOne({
      _id: decoded.sub,
      accountStatus: "ACTIVE",
      isDeleted: false,
    }).select("_id mobile role accountStatus");

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "Account is inactive or unavailable.",
        data: null,
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return unauthorized(res, "Access token expired. Please refresh.");
    }

    return unauthorized(res, "Invalid or expired access token.");
  }
};

// PASSWORD RESET TOKEN
export const verifyPasswordResetTokenMiddleware = (
  req,
  res,
  next
) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return unauthorized(res, "Password reset token is required.");
    }

    const token = authorization.slice(7).trim();
    const decoded = verifyPasswordResetToken(token);

    if (
      decoded.purpose !== "PASSWORD_RESET" ||
      !decoded.sub ||
      !decoded.mobile ||
      !decoded.jti
    ) {
      return unauthorized(res, "Invalid password reset token.");
    }

    req.passwordResetUser = {
      userId: decoded.sub,
      mobile: decoded.mobile,
      tokenId: decoded.jti,
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return unauthorized(
        res,
        "Password reset session expired. Please verify OTP again."
      );
    }

    return unauthorized(res, "Invalid or expired password reset token.");
  }
};
