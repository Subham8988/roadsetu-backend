
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

// REGISTRATION TOKEN SECRET
const getRegistrationSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_REGISTRATION_SECRET must be configured with at least 32 characters."
    );
  }

  return secret;
};

// ACCESS TOKEN SECRET
const getAccessSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_ACCESS_SECRET must be configured with at least 32 characters."
    );
  }

  return secret;
};

// PASSWORD RESET TOKEN SECRET
const getPasswordResetSecret = () => {
  const secret = process.env.JWT_PASSWORD_RESET_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_PASSWORD_RESET_SECRET must be configured with at least 32 characters."
    );
  }

  return secret;
};

// REGISTRATION TOKEN
export const generateRegistrationToken = ({ userId, mobile }) => {
  return jwt.sign(
    {
      mobile,
      purpose: "REGISTRATION",
    },
    getRegistrationSecret(),
    {
      subject: userId.toString(),
      jwtid: randomUUID(),
      expiresIn: process.env.JWT_REGISTRATION_EXPIRES_IN || "30m",
      algorithm: "HS256",
    }
  );
};

export const verifyRegistrationToken = (token) => {
  return jwt.verify(token, getRegistrationSecret(), {
    algorithms: ["HS256"],
  });
};

// ACCESS TOKEN
export const generateAccessToken = ({ userId, role }) => {
  return jwt.sign(
    {
      role,
      purpose: "ACCESS",
    },
    getAccessSecret(),
    {
      subject: userId.toString(),
      jwtid: randomUUID(),
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
      algorithm: "HS256",
    }
  );
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, getAccessSecret(), {
    algorithms: ["HS256"],
  });
};

// PASSWORD RESET TOKEN
export const generatePasswordResetToken = ({ userId, mobile }) => {
  return jwt.sign(
    {
      mobile,
      purpose: "PASSWORD_RESET",
    },
    getPasswordResetSecret(),
    {
      subject: userId.toString(),
      jwtid: randomUUID(),
      expiresIn: process.env.JWT_PASSWORD_RESET_EXPIRES_IN || "10m",
      algorithm: "HS256",
    }
  );
};

export const verifyPasswordResetToken = (token) => {
  return jwt.verify(token, getPasswordResetSecret(), {
    algorithms: ["HS256"],
  });
};
