import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import {
  generateRegistrationToken,
  generatePasswordResetToken,
} from "./token.service.js";

import OTP from "../models/otp.model.js";
import User from "../../users/models/user.model.js";
import { AUTH_CONSTANTS } from "../auth.constants.js";
import { normalizeMobile } from "../../../utils/mobile.util.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getOtpExpiry = () =>
  new Date(Date.now() + AUTH_CONSTANTS.OTP_EXPIRY_MINUTES * 60 * 1000);

const getResendTime = () =>
  new Date(Date.now() + AUTH_CONSTANTS.OTP_RESEND_COOLDOWN_SECONDS * 1000);

const getDevelopmentOtpResponse = () =>
  process.env.NODE_ENV !== "production"
    ? { developmentOtp: AUTH_CONSTANTS.DEVELOPMENT_OTP }
    : {};

/**
 * Common OTP sender.
 * OTP is stored as a bcrypt hash.
 */
const sendOtp = async ({ mobile, purpose, message }) => {
  const now = new Date();

  let otpRecord = await OTP.findOne({ mobile, purpose });

  let sendCount = 1;
  let windowStartedAt = now;

  if (otpRecord) {
    if (otpRecord.resendAvailableAt > now) {
      const remainingSeconds = Math.ceil(
        (otpRecord.resendAvailableAt - now) / 1000
      );

      throw createError(
        `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
        429
      );
    }

    const windowExpired =
      now - otpRecord.windowStartedAt >=
      AUTH_CONSTANTS.OTP_WINDOW_MINUTES * 60 * 1000;

    if (!windowExpired) {
      if (otpRecord.sendCount >= AUTH_CONSTANTS.OTP_MAX_SENDS) {
        throw createError(
          "Maximum OTP requests reached. Please try again later.",
          429
        );
      }

      sendCount = otpRecord.sendCount + 1;
      windowStartedAt = otpRecord.windowStartedAt;
    }
  }

  const otpHash = await bcrypt.hash(
    AUTH_CONSTANTS.DEVELOPMENT_OTP,
    10
  );

  const otpData = {
    otpHash,
    expiresAt: getOtpExpiry(),
    resendAvailableAt: getResendTime(),
    attempts: 0,
    sendCount,
    windowStartedAt,
    verifiedAt: null,
    consumedAt: null,
  };

  if (otpRecord) {
    Object.assign(otpRecord, otpData);
    await otpRecord.save();
  } else {
    try {
      await OTP.create({
        mobile,
        purpose,
        ...otpData,
      });
    } catch (error) {
      if (error.code === 11000) {
        throw createError(
          "OTP request already in progress. Please try again.",
          429
        );
      }

      throw error;
    }
  }

  return {
    mobile,
    expiresIn: AUTH_CONSTANTS.OTP_EXPIRY_MINUTES * 60,
    resendAvailableIn: AUTH_CONSTANTS.OTP_RESEND_COOLDOWN_SECONDS,
    message,
    ...getDevelopmentOtpResponse(),
  };
};

/**
 * Common OTP verification.
 * Returns the verified OTP record but does not consume it.
 */
const verifyOtpRecord = async ({ mobile, otp, purpose }) => {
  if (!/^\d{6}$/.test(String(otp))) {
    throw createError("Please enter a valid 6-digit OTP.");
  }

  const otpRecord = await OTP.findOne({
    mobile,
    purpose,
  }).select("+otpHash");

  if (!otpRecord) {
    throw createError(
      "OTP not found. Please request a new OTP.",
      404
    );
  }

  if (otpRecord.consumedAt) {
    throw createError(
      "OTP has already been used. Please request a new OTP."
    );
  }

  if (otpRecord.expiresAt <= new Date()) {
    throw createError("OTP has expired. Please request a new OTP.");
  }

  if (otpRecord.attempts >= AUTH_CONSTANTS.OTP_MAX_ATTEMPTS) {
    throw createError(
      "Maximum OTP verification attempts exceeded.",
      429
    );
  }

  const isValid = await bcrypt.compare(
    String(otp),
    otpRecord.otpHash
  );

  if (!isValid) {
    await OTP.findOneAndUpdate(
      {
        _id: otpRecord._id,
        attempts: { $lt: AUTH_CONSTANTS.OTP_MAX_ATTEMPTS },
        consumedAt: null,
      },
      { $inc: { attempts: 1 } }
    );

    throw createError("Incorrect OTP. Please try again.");
  }

  return otpRecord;
};

/**
 * REGISTER: SEND OTP
 *
 * New users and PENDING_PASSWORD users can request an OTP.
 * ACTIVE and SUSPENDED users cannot register again.
 */
export const sendRegistrationOtp = async (mobile) => {
  const normalizedMobile = normalizeMobile(mobile);

  if (!normalizedMobile) {
    throw createError("Please enter a valid Indian mobile number.");
  }

  const existingUser = await User.findOne({
    mobile: normalizedMobile,
  }).lean();

  if (existingUser) {
    if (existingUser.accountStatus === "PENDING_PASSWORD") {
      return sendOtp({
        mobile: normalizedMobile,
        purpose: AUTH_CONSTANTS.OTP_PURPOSE.REGISTER,
        nextStep: "OTP_VALIDATION",
        message: "Registration recovery OTP generated successfully.",
      });
    }

    if (existingUser.accountStatus === "SUSPENDED") {
      throw createError(
        "This account is suspended. Please contact support.",
        403
      );
    }

    throw createError(
      "This mobile number is already registered. Please login.",
      409
    );
  }

  return sendOtp({
    mobile: normalizedMobile,
    purpose: AUTH_CONSTANTS.OTP_PURPOSE.REGISTER,
    message: "Registration OTP generated successfully.",
  });
};

/**
 * REGISTER: VERIFY OTP
 *
 * If a PENDING_PASSWORD user already exists, reuse that user.
 * Otherwise create a new pending user.
 */
export const verifyRegistrationOtp = async (mobile, otp) => {
  const normalizedMobile = normalizeMobile(mobile);

  if (!normalizedMobile) {
    throw createError("Invalid mobile number.");
  }

  const otpRecord = await verifyOtpRecord({
    mobile: normalizedMobile,
    otp,
    purpose: AUTH_CONSTANTS.OTP_PURPOSE.REGISTER,
  });

  const session = await mongoose.startSession();
  let registrationUser;

  try {
    await session.withTransaction(async () => {
      const currentOtp = await OTP.findOne({
        _id: otpRecord._id,
        consumedAt: null,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: AUTH_CONSTANTS.OTP_MAX_ATTEMPTS },
      })
        .session(session)
        .select("+otpHash");

      if (!currentOtp) {
        throw createError(
          "OTP is no longer valid. Please request a new OTP."
        );
      }

      const otpStillValid = await bcrypt.compare(
        String(otp),
        currentOtp.otpHash
      );

      if (!otpStillValid) {
        throw createError("OTP verification failed.");
      }

      let user = await User.findOne({
        mobile: normalizedMobile,
      }).session(session);

      if (user) {
        if (user.accountStatus !== "PENDING_PASSWORD") {
          throw createError(
            "This mobile number is already registered. Please login.",
            409
          );
        }

        user.mobileVerifiedAt = new Date();
        await user.save({ session });
      } else {
        const users = await User.create(
          [
            {
              mobile: normalizedMobile,
              mobileVerifiedAt: new Date(),
              accountStatus: "PENDING_PASSWORD",
              role: "USER",
            },
          ],
          { session }
        );

        user = users[0];
      }

      currentOtp.verifiedAt = new Date();
      currentOtp.consumedAt = new Date();

      await currentOtp.save({ session });

      registrationUser = user;
    });
  } catch (error) {
    if (error.code === 11000) {
      throw createError(
        "Registration could not be completed. Please try again.",
        409
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }

  const registrationToken = generateRegistrationToken({
    userId: registrationUser._id,
    mobile: registrationUser.mobile,
  });

  return {
    userId: registrationUser._id,
    mobile: registrationUser.mobile,
    mobileVerified: true,
    accountStatus: registrationUser.accountStatus,
    registrationToken,
    tokenType: "Bearer",
    expiresIn: 1800,
    nextStep: "SET_PASSWORD",
    message: "Mobile number verified successfully.",
  };
};

/**
 * FORGOT PASSWORD: SEND OTP
 */
export const sendForgotPasswordOtp = async (mobile) => {
  const normalizedMobile = normalizeMobile(mobile);

  if (!normalizedMobile) {
    throw createError("Please enter a valid Indian mobile number.");
  }

  const user = await User.findOne({
    mobile: normalizedMobile,
    accountStatus: "ACTIVE",
    isDeleted: false,
  }).lean();

  // Generic response to avoid revealing whether an account exists.
  if (!user) {
    return {
      mobile: normalizedMobile,
      message:
        "If an active account exists for this mobile number, an OTP will be sent.",
    };
  }

  return sendOtp({
    mobile: normalizedMobile,
    purpose: AUTH_CONSTANTS.OTP_PURPOSE.RESET_PASSWORD,
    message: "Password reset OTP generated successfully.",
  });
};

/**
 * FORGOT PASSWORD: VERIFY OTP
 */
export const verifyForgotPasswordOtp = async (mobile, otp) => {
  const normalizedMobile = normalizeMobile(mobile);

  if (!normalizedMobile) {
    throw createError("Invalid mobile number.");
  }

  const user = await User.findOne({
    mobile: normalizedMobile,
    accountStatus: "ACTIVE",
    isDeleted: false,
  }).lean();

  if (!user) {
    throw createError("Invalid OTP or password reset request.", 400);
  }

  const otpRecord = await verifyOtpRecord({
    mobile: normalizedMobile,
    otp,
    purpose: AUTH_CONSTANTS.OTP_PURPOSE.RESET_PASSWORD,
  });

  const consumedOtp = await OTP.findOneAndUpdate(
    {
      _id: otpRecord._id,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: AUTH_CONSTANTS.OTP_MAX_ATTEMPTS },
    },
    {
      $set: {
        verifiedAt: new Date(),
        consumedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!consumedOtp) {
    throw createError(
      "OTP is no longer valid. Please request a new OTP."
    );
  }

  const resetToken = generatePasswordResetToken({
    userId: user._id,
    mobile: normalizedMobile,
  });

  return {
    mobile: normalizedMobile,
    resetToken,
    tokenType: "Bearer",
    expiresIn: 600,
    nextStep: "RESET_PASSWORD",
    message: "OTP verified successfully.",
  };
};