import { ReportModel } from "../models/Report.js";

const clearExpiredBan = async (user) => {
  if (user.ban?.status === "temporary" && user.ban?.until && user.ban.until <= new Date()) {
    user.ban = { status: "none" };
    await user.save();
  }
};

export const moderationService = {
  async getAccessBlockMessage(user) {
    await clearExpiredBan(user);

    if (user.ban?.status === "permanent") {
      return "Your account is permanently banned because of repeated reports.";
    }

    if (user.ban?.status === "temporary") {
      return `Your account is temporarily banned until ${user.ban.until?.toLocaleString()}.`;
    }

    return null;
  },

  async consumeChatQuota(user, env) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    if (!user.chatWindow?.startedAt || user.chatWindow.startedAt < oneHourAgo) {
      user.chatWindow = {
        startedAt: new Date(),
        count: 0,
      };
    }

    if (user.chatWindow.count >= env.maxChatsPerHour) {
      return {
        allowed: false,
        message: `Chat limit reached. Try again later. Max ${env.maxChatsPerHour} chat starts per hour.`,
      };
    }

    user.chatWindow.count += 1;
    await user.save();

    return { allowed: true };
  },

  async isRestricted(user) {
    await clearExpiredBan(user);
    return user.ban?.status === "temporary" || user.ban?.status === "permanent";
  },

  async recordReport({ reporter, target, chatSessionId, reason, env }) {
    await ReportModel.create({
      reporter: reporter._id,
      target: target._id,
      chatSession: chatSessionId,
      reason,
    });

    target.reportCount += 1;
    target.reputation = Math.max(0, (target.reputation ?? 100) - 10);

    if (target.reportCount >= env.reportPermBanThreshold) {
      target.ban = {
        status: "permanent",
        reason: "Report threshold exceeded",
      };
    } else if (target.reportCount >= env.reportTempBanThreshold) {
      target.ban = {
        status: "temporary",
        reason: "Report threshold exceeded",
        until: new Date(Date.now() + env.tempBanHours * 60 * 60 * 1000),
      };
    }

    await target.save();
  },

  async blockUser(user, target) {
    const alreadyBlocked = user.blockedUserIds.some((blockedId) => blockedId.toString() === target._id.toString());
    if (!alreadyBlocked) {
      user.blockedUserIds.push(target._id);
      await user.save();
    }
  },

  usersBlockedEachOther(user, target) {
    return (
      user.blockedUserIds.some((blockedId) => blockedId.toString() === target._id.toString()) ||
      target.blockedUserIds.some((blockedId) => blockedId.toString() === user._id.toString())
    );
  },
};
