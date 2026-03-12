import { MatchModel } from "../models/Match.js";
import { SwipeModel } from "../models/Swipe.js";
import { UserModel } from "../models/User.js";
import { chatService } from "./chatService.js";
import { moderationService } from "./moderationService.js";
import { canonicalMatchPair, overlapScore } from "../utils/formatters.js";

const preferenceMatches = (preferences, gender) => preferences.includes("any") || preferences.includes(gender);

const rankProfile = (viewer, candidate) => {
  const overlap = overlapScore(viewer.interests, candidate.interests);
  const verifiedBonus = candidate.verifiedGender ? 3 : 0;
  const locationBonus =
    viewer.location && candidate.location && viewer.location.toLowerCase() === candidate.location.toLowerCase() ? 1 : 0;

  return overlap * 10 + verifiedBonus + locationBonus;
};

export const datingService = {
  async getNextCandidate(user) {
    const swipedIds = await SwipeModel.find({ user: user._id }).distinct("target");
    const blockedMe = await UserModel.find({ blockedUserIds: user._id }).select("_id");

    const excludedIds = new Set([
      user._id.toString(),
      ...user.blockedUserIds.map((item) => item.toString()),
      ...swipedIds.map((item) => item.toString()),
      ...blockedMe.map((item) => item._id.toString()),
    ]);

    const candidates = await UserModel.find({
      _id: { $nin: [...excludedIds] },
      isProfileComplete: true,
    }).limit(100);

    const rankedCandidates = candidates
      .filter((candidate) => preferenceMatches(user.interestedIn, candidate.gender))
      .filter((candidate) => preferenceMatches(candidate.interestedIn, user.gender))
      .filter((candidate) => !moderationService.usersBlockedEachOther(user, candidate))
      .filter((candidate) => candidate.ban?.status !== "temporary" && candidate.ban?.status !== "permanent")
      .sort((left, right) => rankProfile(user, right) - rankProfile(user, left));

    for (const candidate of rankedCandidates) {
      if (!(await chatService.hasActiveChat(candidate._id))) {
        return candidate;
      }
    }

    return null;
  },

  async recordSwipe(user, target, direction) {
    await SwipeModel.findOneAndUpdate(
      { user: user._id, target: target._id },
      { user: user._id, target: target._id, direction },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    if (direction !== "like") {
      return { match: null };
    }

    const reciprocalLike = await SwipeModel.findOne({
      user: target._id,
      target: user._id,
      direction: "like",
    });

    if (!reciprocalLike) {
      return { match: null };
    }

    const [userA, userB] = canonicalMatchPair(user._id, target._id);
    const match = await MatchModel.findOneAndUpdate(
      { userA, userB },
      { userA, userB, createdFrom: "dating" },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    return { match };
  },

  async getMatchForUser(matchId, userId) {
    return MatchModel.findOne({
      _id: matchId,
      $or: [{ userA: userId }, { userB: userId }],
    });
  },

  async startMatchChat(match, user) {
    const partnerId = match.userA.toString() === user._id.toString() ? match.userB : match.userA;
    const partner = await UserModel.findById(partnerId);

    if (!partner) {
      throw new Error("Matched user not found");
    }

    if ((await chatService.hasActiveChat(user._id)) || (await chatService.hasActiveChat(partner._id))) {
      return { busy: true, partner };
    }

    const chat = await chatService.createChat(user, partner, "match");
    return { busy: false, chat, partner };
  },

  async startDirectChat(user, target) {
    const [userA, userB] = canonicalMatchPair(user._id, target._id);
    await MatchModel.findOneAndUpdate(
      { userA, userB },
      { userA, userB, createdFrom: "dating" },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    if ((await chatService.hasActiveChat(user._id)) || (await chatService.hasActiveChat(target._id))) {
      return { busy: true, partner: target };
    }

    const chat = await chatService.createChat(user, target, "match");
    return { busy: false, chat, partner: target };
  },
};
