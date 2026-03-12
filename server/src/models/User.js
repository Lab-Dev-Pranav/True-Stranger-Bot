import mongoose from "mongoose";
import {
  BAN_STATUSES,
  GENDERS,
  GENDER_PREFERENCES,
  VERIFICATION_STATUSES,
} from "../utils/constants.js";

const userSchema = new mongoose.Schema(
  {
    telegramId: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    username: String,
    firstName: String,
    lastName: String,
    displayName: {
      type: String,
      required: true,
    },
    age: Number,
    gender: {
      type: String,
      enum: GENDERS,
    },
    interestedIn: {
      type: [String],
      enum: GENDER_PREFERENCES,
      default: ["any"],
    },
    location: String,
    interests: {
      type: [String],
      default: [],
    },
    bio: String,
    isProfileComplete: {
      type: Boolean,
      default: false,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: "not_started",
    },
    verifiedGender: {
      type: Boolean,
      default: false,
    },
    verificationConfidence: Number,
    verificationProvider: String,
    selfieFileId: String,
    reputation: {
      type: Number,
      default: 100,
    },
    reportCount: {
      type: Number,
      default: 0,
    },
    blockedUserIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "User",
      default: [],
    },
    ban: {
      status: {
        type: String,
        enum: BAN_STATUSES,
        default: "none",
      },
      reason: String,
      until: Date,
    },
    preferences: {
      randomChatGenderPreference: {
        type: String,
        enum: GENDER_PREFERENCES,
        default: "any",
      },
    },
    chatWindow: {
      startedAt: Date,
      count: {
        type: Number,
        default: 0,
      },
    },
    lastActiveAt: Date,
  },
  {
    timestamps: true,
  },
);

userSchema.index({ gender: 1, isProfileComplete: 1 });
userSchema.index({ interests: 1 });

export const UserModel = mongoose.model("User", userSchema);

