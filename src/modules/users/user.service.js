
import User from "./models/user.model.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// GET LOGGED-IN USER PROFILE
export const getUserProfile = async (userId) => {
  const user = await User.findOne({
    _id: userId,
    isDeleted: false,
  });

  if (!user) {
    throw createError("User profile not found.", 404);
  }

  return user;
};

// UPDATE USER PROFILE
export const updateUserProfile = async (userId, payload) => {
  const user = await User.findOne({
    _id: userId,
    isDeleted: false,
    accountStatus: "ACTIVE",
  });

  if (!user) {
    throw createError("User profile not found or inactive.", 404);
  }

  const allowedFields = [
    "firstName",
    "middleName",
    "lastName",
    "email",
    "gender",
    "dateOfBirth",
    "alternateMobile",
  ];

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      user[field] = payload[field];
    }
  }

  // Merge address fields instead of replacing the entire address.
  if (payload.address) {
    const currentAddress = user.address?.toObject
      ? user.address.toObject()
      : (user.address?.toObject ? user.address.toObject() : {});

    user.address = {
      ...currentAddress,
      ...payload.address,
    };
  }

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      throw createError("This email address is already registered.", 409);
    }
    throw error;
  }

  return user;
};
