
import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
  {
    mobile: {
      type: String,
      required: true,
      match: /^[6-9]\d{9}$/,
    },

    purpose: {
      type: String,
      enum: ["REGISTER", "RESET_PASSWORD", "CHANGE_MOBILE"],
      required: true,
    },

    otpHash: {
      type: String,
      required: true,
      select: false,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    resendAvailableAt: {
      type: Date,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },

    sendCount: {
      type: Number,
      default: 1,
    },

    windowStartedAt: {
      type: Date,
      required: true,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    consumedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "otps",
  }
);

// Only one active OTP document per mobile and purpose.
otpSchema.index(
  { mobile: 1, purpose: 1 },
  { unique: true }
);

// Automatically delete expired OTP records.
otpSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const OTP = mongoose.model("OTP", otpSchema);

export default OTP;
