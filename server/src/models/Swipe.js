import mongoose from "mongoose";
import { SWIPE_DIRECTIONS } from "../utils/constants.js";

const swipeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    target: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    direction: {
      type: String,
      enum: SWIPE_DIRECTIONS,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

swipeSchema.index({ user: 1, target: 1 }, { unique: true });

export const SwipeModel = mongoose.model("Swipe", swipeSchema);

