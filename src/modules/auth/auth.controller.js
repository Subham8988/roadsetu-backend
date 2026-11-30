
import {
  sendRegistrationOtp,
  verifyRegistrationOtp,
  sendForgotPasswordOtp,
  verifyForgotPasswordOtp,
} from "./services/otp.service.js";

import {
  setUserPassword,
  loginUser,
  resetUserPassword,
} from "./auth.service.js";

import {
  createUserSession,
  rotateRefreshToken,
  revokeRefreshToken,
} from "./services/session.service.js";

// REGISTRATION: SEND OTP
export const sendRegistrationOtpController = async (req, res, next) => {
  try {
    const result = await sendRegistrationOtp(req.body.mobile);

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// REGISTRATION: VERIFY OTP
export const verifyRegistrationOtpController = async (req, res, next) => {
  try {
    const result = await verifyRegistrationOtp(
      req.body.mobile,
      req.body.otp
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// REGISTRATION: SET PASSWORD
export const setPasswordController = async (req, res, next) => {
  try {
    const result = await setUserPassword({
      userId: req.registrationUser.userId,
      mobile: req.registrationUser.mobile,
      password: req.body.password,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// LOGIN
export const loginController = async (req, res, next) => {
  try {
    const user = await loginUser({
      mobile: req.body.mobile,
      password: req.body.password,
    });

    const session = await createUserSession(user, req);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        user,
        ...session,
      },
    });
  } catch (error) {
    next(error);
  }
};

// FORGOT PASSWORD: SEND OTP
export const sendForgotPasswordOtpController = async (
  req,
  res,
  next
) => {
  try {
    const result = await sendForgotPasswordOtp(req.body.mobile);

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// FORGOT PASSWORD: VERIFY OTP
export const verifyForgotPasswordOtpController = async (
  req,
  res,
  next
) => {
  try {
    const result = await verifyForgotPasswordOtp(
      req.body.mobile,
      req.body.otp
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// FORGOT PASSWORD: RESET PASSWORD
export const resetPasswordController = async (req, res, next) => {
  try {
    const result = await resetUserPassword({
      userId: req.passwordResetUser.userId,
      mobile: req.passwordResetUser.mobile,
      tokenId: req.passwordResetUser.tokenId,
      password: req.body.password,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// REFRESH ACCESS TOKEN
export const refreshTokenController = async (req, res, next) => {
  try {
    const result = await rotateRefreshToken(
      req.body.refreshToken,
      req
    );

    return res.status(200).json({
      success: true,
      message: "Session refreshed successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// LOGOUT
export const logoutController = async (req, res, next) => {
  try {
    const result = await revokeRefreshToken(
      req.user._id,
      req.body.refreshToken
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};
