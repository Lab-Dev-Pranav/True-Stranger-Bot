import { UserModel } from "../models/User.js";
import { buildDisplayName } from "../utils/formatters.js";

const isProfileComplete = (user) =>
  Boolean(
    user.age &&
      user.gender &&
      user.location &&
      user.interests?.length &&
      user.bio &&
      user.interestedIn?.length,
  );

export const userService = {
  async getOrCreateTelegramUser(telegramUser) {
    const update = {
      username: telegramUser.username ?? "",
      firstName: telegramUser.first_name ?? "",
      lastName: telegramUser.last_name ?? "",
      displayName: buildDisplayName(telegramUser),
      lastActiveAt: new Date(),
    };

    return UserModel.findOneAndUpdate(
      { telegramId: telegramUser.id },
      { $set: update, $setOnInsert: { telegramId: telegramUser.id } },
      { new: true, upsert: true },
    );
  },

  async getById(id) {
    return UserModel.findById(id);
  },

  async updateProfile(user, patch) {
    Object.assign(user, patch);
    user.lastActiveAt = new Date();
    user.isProfileComplete = isProfileComplete(user);
    await user.save();
    return user;
  },

  async save(user) {
    user.lastActiveAt = new Date();
    user.isProfileComplete = isProfileComplete(user);
    await user.save();
    return user;
  },
};

