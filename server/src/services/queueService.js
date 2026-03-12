import { QueueEntryModel } from "../models/QueueEntry.js";
import { chatService } from "./chatService.js";
import { moderationService } from "./moderationService.js";
import { overlapScore } from "../utils/formatters.js";

const preferenceMatches = (preference, gender) => preference === "any" || preference === gender;

const isEligiblePair = async (currentUser, currentPreference, queuedEntry, partner, cooldownMinutes) => {
  if (!partner || !partner.isProfileComplete) {
    return false;
  }

  if (partner._id.toString() === currentUser._id.toString()) {
    return false;
  }

  if (!preferenceMatches(currentPreference, partner.gender)) {
    return false;
  }

  if (!preferenceMatches(queuedEntry.desiredGender, currentUser.gender)) {
    return false;
  }

  if (moderationService.usersBlockedEachOther(currentUser, partner)) {
    return false;
  }

  if ((await moderationService.isRestricted(partner)) || (await moderationService.isRestricted(currentUser))) {
    return false;
  }

  if (await chatService.hasActiveChat(partner._id)) {
    return false;
  }

  if (await chatService.hasRecentRandomChatBetween(currentUser._id, partner._id, cooldownMinutes)) {
    return false;
  }

  return true;
};

const rankCandidate = (currentUser, partner, queuedEntry) => {
  const overlap = overlapScore(currentUser.interests, partner.interests);
  const waitMinutes = Math.min(
    5,
    Math.max(0, Math.round((Date.now() - queuedEntry.createdAt.getTime()) / 60000)),
  );
  const verificationBonus = partner.verifiedGender ? 2 : 0;
  const sameLocationBonus =
    currentUser.location && partner.location && currentUser.location.toLowerCase() === partner.location.toLowerCase()
      ? 1
      : 0;

  return overlap * 10 + waitMinutes + verificationBonus + sameLocationBonus;
};

export const queueService = {
  async leaveQueue(userId) {
    await QueueEntryModel.deleteOne({ user: userId });
  },

  async joinQueue(user, desiredGender, cooldownMinutes) {
    await QueueEntryModel.deleteOne({ user: user._id });
    await QueueEntryModel.create({
      user: user._id,
      desiredGender,
      interestsSnapshot: user.interests ?? [],
    });

    const waitingEntries = await QueueEntryModel.find({
      status: "waiting",
      user: { $ne: user._id },
    }).populate("user");

    let bestCandidate = null;
    let bestScore = -1;

    for (const entry of waitingEntries) {
      const partner = entry.user;
      if (!partner || typeof partner === "string") {
        continue;
      }

      const eligible = await isEligiblePair(user, desiredGender, entry, partner, cooldownMinutes);
      if (!eligible) {
        continue;
      }

      const score = rankCandidate(user, partner, entry);
      if (score > bestScore) {
        bestScore = score;
        bestCandidate = { entry, partner };
      }
    }

    if (!bestCandidate) {
      return { status: "waiting" };
    }

    await QueueEntryModel.deleteMany({
      _id: { $in: [bestCandidate.entry._id] },
    });
    await QueueEntryModel.deleteOne({ user: user._id });

    const chat = await chatService.createChat(user, bestCandidate.partner, "random");
    return { status: "matched", chat, partner: bestCandidate.partner };
  },
};
