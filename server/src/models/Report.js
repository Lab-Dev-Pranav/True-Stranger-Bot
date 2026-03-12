import mongoose from "mongoose";
import { REPORT_STATUSES } from "../utils/constants.js";

const reportSchema = new mongoose.Schema(
  {
    reporter: {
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
    chatSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatSession",
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: REPORT_STATUSES,
      default: "open",
    },
  },
  {
    timestamps: true,
  },
);

reportSchema.index({ reporter: 1, target: 1, createdAt: -1 });

export const ReportModel = mongoose.model("Report", reportSchema);

