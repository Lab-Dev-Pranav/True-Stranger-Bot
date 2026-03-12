import { ChatSessionModel } from "../models/ChatSession.js";
import { UserModel } from "../models/User.js";

export const chatService = {
  async getActiveChatForUser(userId) {
    return ChatSessionModel.findOne({ participants: userId, status: "active" });
  },

  async hasActiveChat(userId) {
    const activeChat = await ChatSessionModel.exists({ participants: userId, status: "active" });
    return Boolean(activeChat);
  },

  async createChat(userA, userB, mode) {
    return ChatSessionModel.create({
      participants: [userA._id, userB._id],
      mode,
      status: "active",
    });
  },

  async hasRecentRandomChatBetween(userAId, userBId, cooldownMinutes) {
    if (!cooldownMinutes || cooldownMinutes <= 0) {
      return false;
    }

    const cutoff = new Date(Date.now() - cooldownMinutes * 60 * 1000);
    const recentChat = await ChatSessionModel.exists({
      mode: "random",
      status: "ended",
      participants: {
        $all: [userAId, userBId],
      },
      endedAt: { $gte: cutoff },
    });

    return Boolean(recentChat);
  },

  async getPartner(chat, userId) {
    const partnerId = chat.participants.find((participant) => participant.toString() !== userId.toString());
    return UserModel.findById(partnerId);
  },

  async endChat(chat, endedBy) {
    if (chat.status === "ended") {
      return chat;
    }

    chat.status = "ended";
    chat.endedBy = endedBy;
    chat.endedAt = new Date();
    await chat.save();
    return chat;
  },
};
