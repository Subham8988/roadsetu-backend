
import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    addressLine1: {
      type: String,
      trim: true,
      maxlength: 150,
      default: null,
    },
    addressLine2: {
      type: String,
      trim: true,
      maxlength: 150,
      default: null,
    },
    landmark: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },
    city: {
      type: String,
      trim: true,
      maxlength: 80,
      default: null,
    },
    state: {
      type: String,
      trim: true,
      maxlength: 80,
      default: null,
    },
    pincode: {
      type: String,
      trim: true,
      match: [/^[1-9][0-9]{5}$/, "Invalid Indian pincode"],
      default: null,
    },
    country: {
      type: String,
      trim: true,
      default: "India",
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    mobile: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^[6-9]\d{9}$/, "Invalid Indian mobile number"],
    },

    mobileVerifiedAt: {
      type: Date,
      default: null,
    },

    passwordHash: {
      type: String,
      select: false,
      default: undefined,
    },

    firstName: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },

    middleName: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },

    lastName: {
      type: String,
      trim: true,
      maxlength: 50,
      default: null,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 150,
      default: undefined,
    },

    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"],
      default: null,
    },

    dateOfBirth: {
      type: Date,
      default: null,
    },

    alternateMobile: {
      type: String,
      trim: true,
      match: [/^[6-9]\d{9}$/, "Invalid alternate mobile number"],
      default: null,
    },

    address: {
      type: addressSchema,
      default: () => ({}),
    },

    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
    },

    accountStatus: {
      type: String,
      enum: ["PENDING_PASSWORD", "ACTIVE", "SUSPENDED"],
      default: "PENDING_PASSWORD",
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "users",
  }
);

// Unique mobile number for every account.
userSchema.index({ mobile: 1 }, { unique: true });

// Email must be unique when supplied.
userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      email: { $type: "string" },
    },
  }
);

// Useful for filtering active accounts.
userSchema.index({ accountStatus: 1 });

// Never return password hash in JSON.
userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    return ret;
  },
});

const User = mongoose.model("User", userSchema);

export default User;
