import mongoose from "mongoose";

const matchSchema = new mongoose.Schema(
  {
    userA: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    userB: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    createdFrom: {
      type: String,
      enum: ["dating"],
      default: "dating",
    },
  },
  {
    timestamps: true,
  },
);

matchSchema.index({ userA: 1, userB: 1 }, { unique: true });

export const MatchModel = mongoose.model("Match", matchSchema);

