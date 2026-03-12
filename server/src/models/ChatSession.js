import mongoose from "mongoose";
import { CHAT_MODES, CHAT_STATUSES } from "../utils/constants.js";

const chatSessionSchema = new mongoose.Schema(
  {
    participants: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "User",
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length === 2,
        message: "Chat sessions require exactly two participants",
      },
    },
    mode: {
      type: String,
      enum: CHAT_MODES,
      required: true,
    },
    status: {
      type: String,
      enum: CHAT_STATUSES,
      default: "active",
      index: true,
    },
    endedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    endedAt: Date,
  },
  {
    timestamps: true,
  },
);

chatSessionSchema.index({ participants: 1, status: 1 });
chatSessionSchema.index({ mode: 1, endedAt: -1 });

export const ChatSessionModel = mongoose.model("ChatSession", chatSessionSchema);
