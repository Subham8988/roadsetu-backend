
import {
  getUserProfile,
  updateUserProfile,
} from "./user.service.js";

// GET PROFILE
export const getUserProfileController = async (req, res, next) => {
  try {
    const user = await getUserProfile(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Profile retrieved successfully.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE PROFILE
export const updateUserProfileController = async (req, res, next) => {
  try {
    const user = await updateUserProfile(
      req.user._id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
