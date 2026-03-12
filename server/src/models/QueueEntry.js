import mongoose from "mongoose";
import { GENDER_PREFERENCES } from "../utils/constants.js";

const queueEntrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    desiredGender: {
      type: String,
      enum: GENDER_PREFERENCES,
      required: true,
    },
    interestsSnapshot: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["waiting", "matched"],
      default: "waiting",
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

queueEntrySchema.index({ status: 1, desiredGender: 1, createdAt: 1 });

export const QueueEntryModel = mongoose.model("QueueEntry", queueEntrySchema);

