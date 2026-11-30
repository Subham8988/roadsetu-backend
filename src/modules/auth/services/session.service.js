import { randomUUID } from "node:crypto";

import RefreshToken from "../models/refresh-token.model.js";
import User from "../../users/models/user.model.js";

import { generateAccessToken } from "./token.service.js";
import {
  generateRefreshToken,
  hashToken,
} from "../../../utils/token.util.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const REFRESH_TOKEN_DAYS = 30;

const getRefreshExpiry = () => {
  return new Date(
    Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
  );
};

const getRequestMetadata = (req) => ({
  userAgent: req.get("user-agent")?.slice(0, 500) || null,
  ipAddress: req.ip || null,
});

export const createUserSession = async (user, req) => {
  const refreshToken = generateRefreshToken();
  const tokenHash = hashToken(refreshToken);

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    tokenFamily: randomUUID(),
    expiresAt: getRefreshExpiry(),
    ...getRequestMetadata(req),
  });

  const accessToken = generateAccessToken({
    userId: user._id,
    role: user.role,
  });

  return {
    accessToken,
    refreshToken,
    tokenType: "Bearer",
    accessTokenExpiresIn: 900,
    refreshTokenExpiresIn: REFRESH_TOKEN_DAYS * 24 * 60 * 60,
  };
};

export const rotateRefreshToken = async (rawRefreshToken, req) => {
  if (!rawRefreshToken || typeof rawRefreshToken !== "string") {
    throw createError("Refresh token is required.", 401);
  }

  const oldHash = hashToken(rawRefreshToken);

  const existingToken = await RefreshToken.findOne({
    tokenHash: oldHash,
  }).select("+tokenHash");

  if (!existingToken) {
    throw createError("Invalid refresh token.", 401);
  }

  if (existingToken.revokedAt) {
    // A revoked token being reused may indicate token theft.
    await RefreshToken.updateMany(
      {
        tokenFamily: existingToken.tokenFamily,
        revokedAt: null,
      },
      {
        $set: { revokedAt: new Date() },
      }
    );

    throw createError(
      "Refresh token reuse detected. Please login again.",
      401
    );
  }

  if (existingToken.expiresAt <= new Date()) {
    throw createError("Refresh token has expired. Please login again.", 401);
  }

  const user = await User.findOne({
    _id: existingToken.userId,
    accountStatus: "ACTIVE",
    isDeleted: false,
  });

  if (!user) {
    await RefreshToken.updateMany(
      { tokenFamily: existingToken.tokenFamily, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    throw createError("Account is not active. Please contact support.", 403);
  }

  const newRefreshToken = generateRefreshToken();
  const newHash = hashToken(newRefreshToken);

  // Atomically revoke the old token so it cannot be rotated twice.
  const revoked = await RefreshToken.findOneAndUpdate(
    {
      _id: existingToken._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        revokedAt: new Date(),
        replacedByTokenHash: newHash,
      },
    },
    { new: true }
  );

  if (!revoked) {
    throw createError("Refresh token is no longer valid.", 401);
  }

  await RefreshToken.create({
    userId: user._id,
    tokenHash: newHash,
    tokenFamily: existingToken.tokenFamily,
    expiresAt: getRefreshExpiry(),
    ...getRequestMetadata(req),
  });

  const accessToken = generateAccessToken({
    userId: user._id,
    role: user.role,
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
    tokenType: "Bearer",
    accessTokenExpiresIn: 900,
    refreshTokenExpiresIn: REFRESH_TOKEN_DAYS * 24 * 60 * 60,
  };
};

export const revokeRefreshToken = async (userId, rawRefreshToken) => {
  if (!rawRefreshToken || typeof rawRefreshToken !== "string") {
    throw createError("Refresh token is required.", 400);
  }

  const tokenHash = hashToken(rawRefreshToken);

  const result = await RefreshToken.findOneAndUpdate(
    {
      userId,
      tokenHash,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    }
  );

  if (!result) {
    throw createError("Refresh token is invalid or already revoked.", 401);
  }

  return { message: "Logged out successfully." };
};

export const revokeAllUserSessions = async (userId) => {
  await RefreshToken.updateMany(
    {
      userId,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    }
  );

  return true;
};