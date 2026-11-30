import User from "../users/models/user.model.js";

import {
  hashPassword,
  comparePassword,
} from "../../utils/password.util.js";

import { normalizeMobile } from "../../utils/mobile.util.js";

import { revokeAllUserSessions } from "./services/session.service.js";


const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const setUserPassword = async ({
  userId,
  mobile,
  password,
}) => {
  // Hash password before storing.
  const passwordHash = await hashPassword(password);

  // Atomic update: only a pending account can be activated.
  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      mobile,
      accountStatus: "PENDING_PASSWORD",
      mobileVerifiedAt: { $ne: null },
      isDeleted: false,
    },
    {
      $set: {
        passwordHash,
        accountStatus: "ACTIVE",
      },
    },
    {
      new: true,
      runValidators: true,
    }
  ).select("_id mobile accountStatus mobileVerifiedAt");

  if (!user) {
    throw createError(
      "Registration is already completed or the registration session is invalid.",
      409
    );
  }

  return {
    userId: user._id,
    mobile: user.mobile,
    accountStatus: user.accountStatus,
    registeredAt: user.createdAt,
    message: "Password created successfully. Your account is now active.",
  };
};





// LOGIN USER
export const loginUser = async ({ mobile, password }) => {
  const normalizedMobile = normalizeMobile(mobile);

  if (!normalizedMobile || !password) {
    throw createError("Invalid mobile number or password.", 400);
  }

  const user = await User.findOne({
    mobile: normalizedMobile,
    isDeleted: false,
  }).select("+passwordHash");

  if (!user || user.accountStatus !== "ACTIVE" || !user.passwordHash) {
    throw createError("Invalid mobile number or password.", 401);
  }

  const isPasswordValid = await comparePassword(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw createError("Invalid mobile number or password.", 401);
  }

  user.lastLoginAt = new Date();
  await user.save();

  user.passwordHash = undefined;

  return user;
};


// RESET USER PASSWORD
export const resetUserPassword = async ({
  userId,
  mobile,
  tokenId,
  password,
}) => {
  if (!userId || !mobile || !tokenId || !password) {
    throw createError("Invalid password reset request.", 400);
  }

  const normalizedMobile = normalizeMobile(mobile);

  if (!normalizedMobile) {
    throw createError("Invalid password reset request.", 400);
  }

  const user = await User.findOne({
    _id: userId,
    mobile: normalizedMobile,
    isDeleted: false,
    accountStatus: "ACTIVE",
  });

  if (!user) {
    throw createError("User account not found or inactive.", 404);
  }

  if (typeof password !== "string" || password.length < 8) {
    throw createError("Password must be at least 8 characters.", 400);
  }

  user.passwordHash = await hashPassword(password);
  await user.save();

  // Invalidate all existing login sessions.
  await revokeAllUserSessions(user._id);

  return {
    message: "Password reset successfully. Please login again.",
  };
};