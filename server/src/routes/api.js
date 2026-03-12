import express from "express";
import { ChatSessionModel } from "../models/ChatSession.js";
import { MatchModel } from "../models/Match.js";
import { QueueEntryModel } from "../models/QueueEntry.js";
import { ReportModel } from "../models/Report.js";
import { UserModel } from "../models/User.js";

export const createApiRouter = (bot) => {
  const router = express.Router();

  router.get("/health", async (_req, res, next) => {
    try {
      res.set("Cache-Control", "no-store");
      const [users, waitingQueue, activeChats] = await Promise.all([
        UserModel.countDocuments(),
        QueueEntryModel.countDocuments({ status: "waiting" }),
        ChatSessionModel.countDocuments({ status: "active" }),
      ]);

      res.json({
        ok: true,
        botUsername: bot.botInfo?.username ?? null,
        users,
        waitingQueue,
        activeChats,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  });

  router.get("/dashboard/summary", async (_req, res, next) => {
    try {
      res.set("Cache-Control", "no-store");
      const [
        totalUsers,
        completeProfiles,
        verifiedProfiles,
        waitingQueue,
        activeChats,
        totalMatches,
        openReports,
        temporaryBans,
        permanentBans,
        recentReports,
        recentUsers,
        waitingUsers,
        activeSessions,
        recentMatches,
      ] = await Promise.all([
        UserModel.countDocuments(),
        UserModel.countDocuments({ isProfileComplete: true }),
        UserModel.countDocuments({ verificationStatus: "verified" }),
        QueueEntryModel.countDocuments({ status: "waiting" }),
        ChatSessionModel.countDocuments({ status: "active" }),
        MatchModel.countDocuments(),
        ReportModel.countDocuments({ status: "open" }),
        UserModel.countDocuments({ "ban.status": "temporary" }),
        UserModel.countDocuments({ "ban.status": "permanent" }),
        ReportModel.find()
          .sort({ createdAt: -1 })
          .limit(8)
          .populate("reporter", "displayName")
          .populate("target", "displayName"),
        UserModel.find()
          .sort({ updatedAt: -1, createdAt: -1 })
          .limit(8)
          .select("displayName gender location isProfileComplete verificationStatus lastActiveAt createdAt"),
        QueueEntryModel.find({ status: "waiting" })
          .sort({ updatedAt: -1, createdAt: -1 })
          .limit(8)
          .populate("user", "displayName gender location verificationStatus"),
        ChatSessionModel.find({ status: "active" })
          .sort({ updatedAt: -1, createdAt: -1 })
          .limit(8)
          .populate("participants", "displayName gender location verificationStatus"),
        MatchModel.find()
          .sort({ createdAt: -1 })
          .limit(8)
          .populate("userA", "displayName location")
          .populate("userB", "displayName location"),
      ]);

      res.json({
        metrics: {
          totalUsers,
          completeProfiles,
          verifiedProfiles,
          waitingQueue,
          activeChats,
          totalMatches,
          openReports,
          temporaryBans,
          permanentBans,
        },
        recentReports: recentReports.map((report) => ({
          id: report._id,
          reason: report.reason,
          createdAt: report.createdAt,
          reporter: report.reporter?.displayName ?? "Unknown",
          target: report.target?.displayName ?? "Unknown",
        })),
        live: {
          recentUsers: recentUsers.map((user) => ({
            id: user._id,
            displayName: user.displayName,
            gender: user.gender ?? "unset",
            location: user.location ?? "Unknown",
            isProfileComplete: user.isProfileComplete,
            verificationStatus: user.verificationStatus,
            lastActiveAt: user.lastActiveAt ?? user.updatedAt ?? user.createdAt,
            createdAt: user.createdAt,
          })),
          waitingUsers: waitingUsers.map((entry) => ({
            id: entry._id,
            desiredGender: entry.desiredGender,
            queuedAt: entry.createdAt,
            user: {
              displayName: entry.user?.displayName ?? "Unknown",
              gender: entry.user?.gender ?? "unset",
              location: entry.user?.location ?? "Unknown",
              verificationStatus: entry.user?.verificationStatus ?? "not_started",
            },
          })),
          activeSessions: activeSessions.map((session) => ({
            id: session._id,
            mode: session.mode,
            startedAt: session.createdAt,
            participants: session.participants.map((participant) => ({
              id: participant._id,
              displayName: participant.displayName ?? "Unknown",
              gender: participant.gender ?? "unset",
              location: participant.location ?? "Unknown",
              verificationStatus: participant.verificationStatus ?? "not_started",
            })),
          })),
          recentMatches: recentMatches.map((match) => ({
            id: match._id,
            createdAt: match.createdAt,
            createdFrom: match.createdFrom,
            userA: {
              displayName: match.userA?.displayName ?? "Unknown",
              location: match.userA?.location ?? "Unknown",
            },
            userB: {
              displayName: match.userB?.displayName ?? "Unknown",
              location: match.userB?.location ?? "Unknown",
            },
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
};
