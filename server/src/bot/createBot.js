import { Markup, Telegraf, session } from "telegraf";
import {
  mainMenuKeyboard,
  randomPreferenceKeyboard,
  profileActionsKeyboard,
  genderKeyboard,
  preferenceKeyboard,
  isEditableField,
  usesTextInput,
} from "./keyboards.js";
import { formatAnonymousProfileCard, formatProfileCard, formatRandomChatIntro } from "../utils/formatters.js";
import { MAIN_MENU } from "../utils/constants.js";
import { userService } from "../services/userService.js";
import { moderationService } from "../services/moderationService.js";
import { queueService } from "../services/queueService.js";
import { chatService } from "../services/chatService.js";
import { datingService } from "../services/datingService.js";
import { createVerificationService } from "../services/verificationService.js";

const defaultSession = () => ({
  onboardingStep: null,
  editingField: null,
  awaitingVerification: false,
  awaitingReport: null,
});

const clearPendingState = (ctx) => {
  ctx.session.onboardingStep = null;
  ctx.session.editingField = null;
  ctx.session.awaitingVerification = false;
  ctx.session.awaitingReport = null;
};

const requiresProfile = async (ctx, user) => {
  if (user.isProfileComplete) {
    return false;
  }

  ctx.session.onboardingStep = "age";
  await ctx.reply("Before using the bot, complete your profile.\n\nHow old are you?", mainMenuKeyboard());
  return true;
};

const replyWithProfileCard = async (ctx, user) => {
  const caption = formatProfileCard(user);

  if (user.selfieFileId) {
    await ctx.replyWithPhoto(user.selfieFileId, {
      caption,
      ...profileActionsKeyboard(),
    });
    return;
  }

  await ctx.reply(caption, profileActionsKeyboard());
};

const resolveUser = async (ctx) => {
  if (!ctx.from) {
    return null;
  }

  const user = await userService.getOrCreateTelegramUser(ctx.from);
  const blockMessage = await moderationService.getAccessBlockMessage(user);

  if (blockMessage) {
    await ctx.reply(blockMessage, mainMenuKeyboard());
    return null;
  }

  return user;
};

const promptForField = async (ctx, field, mode = "edit") => {
  if (field === "age") {
    await ctx.reply(mode === "onboarding" ? "How old are you?" : "Send your new age.");
    return;
  }

  if (field === "gender") {
    await ctx.reply(
      "Choose your gender.",
      genderKeyboard(mode === "onboarding" ? "onboard:gender" : "profile:setgender"),
    );
    return;
  }

  if (field === "preference") {
    await ctx.reply(
      "Who do you want to match with?",
      preferenceKeyboard(mode === "onboarding" ? "onboard:pref" : "profile:setpref"),
    );
    return;
  }

  if (field === "location") {
    await ctx.reply(mode === "onboarding" ? "What city are you in?" : "Send your new location.");
    return;
  }

  if (field === "interests") {
    await ctx.reply("Send interests separated by commas.\nExample: music, travel, anime");
    return;
  }

  if (field === "bio") {
    await ctx.reply("Write a short bio about yourself.");
  }
};

const continueOnboarding = async (ctx, step) => {
  ctx.session.onboardingStep = step;
  await promptForField(ctx, step, "onboarding");
};

const notifyChatStarted = async (bot, chat, initiator, partner) => {
  const randomChatText = "Anonymous chat connected.\nUse /next, /report, /block, or /end.";
  const profileChatText = "You are now connected.\nUse /report, /block, or /end.";

  const initiatorText = chat.mode === "random" ? randomChatText : profileChatText;
  const partnerText = chat.mode === "random" ? randomChatText : profileChatText;

  await bot.telegram.sendMessage(initiator.telegramId, initiatorText, Markup.removeKeyboard());
  await bot.telegram.sendMessage(partner.telegramId, partnerText, Markup.removeKeyboard());
};

const endCurrentChat = async (bot, user, reasonText = "Chat ended.") => {
  const activeChat = await chatService.getActiveChatForUser(user._id);
  if (!activeChat) {
    return null;
  }

  const partner = await chatService.getPartner(activeChat, user._id);
  await chatService.endChat(activeChat, user._id);

  if (partner) {
    await bot.telegram.sendMessage(partner.telegramId, reasonText, mainMenuKeyboard()).catch(() => null);
  }

  return { chat: activeChat, partner };
};

const processTextField = async (ctx, user, field, value) => {
  if (field === "age") {
    const age = Number(value);
    if (!Number.isInteger(age) || age < 18 || age > 99) {
      await ctx.reply("Send a valid age between 18 and 99.");
      return false;
    }

    await userService.updateProfile(user, { age });
    return true;
  }

  if (field === "location") {
    if (value.trim().length < 2) {
      await ctx.reply("Location is too short.");
      return false;
    }

    await userService.updateProfile(user, { location: value.trim() });
    return true;
  }

  if (field === "interests") {
    const interests = value
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 8);

    if (!interests.length) {
      await ctx.reply("Send at least one interest separated by commas.");
      return false;
    }

    await userService.updateProfile(user, { interests });
    return true;
  }

  if (field === "bio") {
    if (value.trim().length < 10) {
      await ctx.reply("Bio should be at least 10 characters.");
      return false;
    }

    await userService.updateProfile(user, { bio: value.trim().slice(0, 280) });
    return true;
  }

  return false;
};

const showDashboardMenu = async (ctx, user) => {
  await ctx.reply(`Welcome\n\nChoose a mode, ${user.displayName}.`, mainMenuKeyboard());
};

const showRandomChatOptions = async (ctx, user) => {
  if (await requiresProfile(ctx, user)) {
    return;
  }

  await ctx.reply(formatRandomChatIntro(), randomPreferenceKeyboard());
};

const showProfile = async (ctx, user) => {
  if (await requiresProfile(ctx, user)) {
    return;
  }

  await replyWithProfileCard(ctx, user);
};

const sendAnonymousPartnerCard = async (bot, recipientTelegramId, partner) => {
  await bot.telegram.sendMessage(
    recipientTelegramId,
    formatAnonymousProfileCard(partner),
    Markup.removeKeyboard(),
  );
};

const showDatingCandidate = async (ctx, user, bot, env) => {
  if (await requiresProfile(ctx, user)) {
    return;
  }

  if (await chatService.hasActiveChat(user._id)) {
    await ctx.reply("End your current chat before starting a new one.", mainMenuKeyboard());
    return;
  }

  const quota = await moderationService.consumeChatQuota(user, env);
  if (!quota.allowed) {
    await ctx.reply(quota.message, mainMenuKeyboard());
    return;
  }

  const candidate = await datingService.getNextCandidate(user);
  if (!candidate) {
    await ctx.reply("No more profiles right now. Try again later.", mainMenuKeyboard());
    return;
  }

  const result = await datingService.startDirectChat(user, candidate);
  if (result.busy) {
    await ctx.reply("No available profiles are free right now. Try again in a moment.", mainMenuKeyboard());
    return;
  }

  await sendAnonymousPartnerCard(bot, user.telegramId, candidate);
  await sendAnonymousPartnerCard(bot, candidate.telegramId, user);
  await notifyChatStarted(bot, result.chat, user, candidate);
};

export const createBot = (env) => {
  const bot = new Telegraf(env.botToken);
  const verificationService = createVerificationService(env);

  bot.use(session({ defaultSession }));

  bot.command("start", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    clearPendingState(ctx);

    if (!user.isProfileComplete) {
      await continueOnboarding(ctx, "age");
      return;
    }

    await showDashboardMenu(ctx, user);
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(
      [
        "/start",
        "/menu",
        "/profile",
        "/random",
        "/match",
        "/next",
        "/end",
        "/report",
        "/block",
        "",
        "Use /random for anonymous chat, /match for direct profile chat, and /profile to manage your account.",
      ].join("\n"),
      mainMenuKeyboard(),
    );
  });

  bot.command("menu", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    clearPendingState(ctx);
    await showDashboardMenu(ctx, user);
  });

  bot.command("profile", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    await showProfile(ctx, user);
  });

  bot.command("random", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    await showRandomChatOptions(ctx, user);
  });

  bot.command("match", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    await showDatingCandidate(ctx, user, bot, env);
  });

  bot.command("next", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    const activeChat = await chatService.getActiveChatForUser(user._id);
    if (!activeChat) {
      const quota = await moderationService.consumeChatQuota(user, env);
      if (!quota.allowed) {
        await ctx.reply(quota.message, mainMenuKeyboard());
        return;
      }

      const queued = await queueService.joinQueue(
        user,
        user.preferences.randomChatGenderPreference ?? "any",
        env.randomRematchCooldownMinutes,
      );

      if (queued.status === "matched") {
        await notifyChatStarted(bot, queued.chat, user, queued.partner);
      } else {
        await ctx.reply("Waiting for a new match...", mainMenuKeyboard());
      }
      return;
    }

    if (activeChat.mode !== "random") {
      await ctx.reply("/next only works in random chat. Use /end for profile chat.", mainMenuKeyboard());
      return;
    }

    await endCurrentChat(bot, user, "The other user skipped the chat.");

    const quota = await moderationService.consumeChatQuota(user, env);
    if (!quota.allowed) {
      await ctx.reply(quota.message, mainMenuKeyboard());
      return;
    }

    const result = await queueService.joinQueue(
      user,
      user.preferences.randomChatGenderPreference ?? "any",
      env.randomRematchCooldownMinutes,
    );

    if (result.status === "matched") {
      await notifyChatStarted(bot, result.chat, user, result.partner);
      return;
    }

    await ctx.reply("Waiting for a new match...", mainMenuKeyboard());
  });

  bot.command("end", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    const ended = await endCurrentChat(bot, user, "The chat has been ended.");
    await queueService.leaveQueue(user._id);

    if (!ended) {
      await ctx.reply("You are not in an active chat.", mainMenuKeyboard());
      return;
    }

    await ctx.reply("Chat ended.", mainMenuKeyboard());
  });

  bot.command("block", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    const activeChat = await chatService.getActiveChatForUser(user._id);
    if (!activeChat) {
      await ctx.reply("You are not in an active chat.", mainMenuKeyboard());
      return;
    }

    const partner = await chatService.getPartner(activeChat, user._id);
    if (!partner) {
      await ctx.reply("Partner not found.", mainMenuKeyboard());
      return;
    }

    await moderationService.blockUser(user, partner);
    await endCurrentChat(bot, user, "The other user ended the chat.");
    await ctx.reply("User blocked and chat ended.", mainMenuKeyboard());
  });

  bot.command("report", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    const activeChat = await chatService.getActiveChatForUser(user._id);
    if (!activeChat) {
      await ctx.reply("You can only report someone during an active chat.", mainMenuKeyboard());
      return;
    }

    const partner = await chatService.getPartner(activeChat, user._id);
    if (!partner) {
      await ctx.reply("Partner not found.", mainMenuKeyboard());
      return;
    }

    ctx.session.awaitingReport = {
      targetId: partner._id.toString(),
      chatSessionId: activeChat._id.toString(),
    };

    await ctx.reply("Send a short reason for the report.");
  });

  bot.action(/^onboard:gender:(male|female|other)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    await userService.updateProfile(user, { gender: ctx.match[1] });
    await continueOnboarding(ctx, "preference");
  });

  bot.action(/^onboard:pref:(male|female|other|any)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    await userService.updateProfile(user, { interestedIn: [ctx.match[1]] });
    await continueOnboarding(ctx, "location");
  });

  bot.action(/^profile:edit:(age|gender|preference|location|interests|bio)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const field = ctx.match[1];

    if (field === "gender") {
      await ctx.reply("Gender can only be selected during profile creation.");
      return;
    }

    if (!isEditableField(field)) {
      return;
    }

    ctx.session.editingField = field;
    await promptForField(ctx, field);
  });

  bot.action(/^profile:setgender:(male|female|other)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    await ctx.reply("Gender can only be selected during profile creation.");
  });

  bot.action(/^profile:setpref:(male|female|other|any)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    await userService.updateProfile(user, { interestedIn: [ctx.match[1]] });
    ctx.session.editingField = null;
    await replyWithProfileCard(ctx, user);
  });

  bot.action("profile:verify", async (ctx) => {
    await ctx.answerCbQuery();
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    if (await requiresProfile(ctx, user)) {
      return;
    }

    ctx.session.awaitingVerification = true;
    await ctx.reply("Send a clear selfie to verify your selected gender.");
  });

  bot.action(/^random:pref:(male|female|other|any)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const preference = ctx.match[1];
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    if (await requiresProfile(ctx, user)) {
      return;
    }

    if (await chatService.hasActiveChat(user._id)) {
      await ctx.reply("You already have an active chat. Use /next or /end first.", mainMenuKeyboard());
      return;
    }

    const quota = await moderationService.consumeChatQuota(user, env);
    if (!quota.allowed) {
      await ctx.reply(quota.message, mainMenuKeyboard());
      return;
    }

    user.preferences.randomChatGenderPreference = preference;
    await userService.save(user);

    const result = await queueService.joinQueue(user, preference, env.randomRematchCooldownMinutes);
    if (result.status === "matched") {
      await notifyChatStarted(bot, result.chat, user, result.partner);
      return;
    }

    await ctx.reply("Waiting for match...", mainMenuKeyboard());
  });

  bot.on("photo", async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    if (ctx.session.awaitingVerification) {
      const photo = ctx.message.photo.at(-1);
      if (!photo) {
        await ctx.reply("Send a clear selfie image.");
        return;
      }

      const fileLink = await ctx.telegram.getFileLink(photo.file_id);
      const outcome = await verificationService.verify({
        fileUrl: fileLink.toString(),
        selectedGender: user.gender,
      });

      await userService.updateProfile(user, {
        selfieFileId: photo.file_id,
        verificationStatus: outcome.status,
        verifiedGender: outcome.status === "verified",
        verificationConfidence: outcome.confidence,
        verificationProvider: outcome.provider,
      });

      ctx.session.awaitingVerification = false;
      await ctx.reply(
        outcome.note ? `Verification result: ${outcome.note}` : `Verification status: ${outcome.status}`,
        mainMenuKeyboard(),
      );
      return;
    }

    const activeChat = await chatService.getActiveChatForUser(user._id);
    if (!activeChat) {
      await ctx.reply("Use the menu to start chatting or manage your profile.", mainMenuKeyboard());
      return;
    }

    const partner = await chatService.getPartner(activeChat, user._id);
    if (!partner) {
      await ctx.reply("Partner not found.", mainMenuKeyboard());
      return;
    }

    await ctx.telegram.copyMessage(partner.telegramId, ctx.chat.id, ctx.message.message_id);
  });

  bot.on(["sticker", "voice", "video", "video_note", "document", "animation", "audio"], async (ctx) => {
    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    const activeChat = await chatService.getActiveChatForUser(user._id);
    if (!activeChat) {
      await ctx.reply("Use the menu to start chatting or manage your profile.", mainMenuKeyboard());
      return;
    }

    const partner = await chatService.getPartner(activeChat, user._id);
    if (!partner) {
      await ctx.reply("Partner not found.", mainMenuKeyboard());
      return;
    }

    await ctx.telegram.copyMessage(partner.telegramId, ctx.chat.id, ctx.message.message_id);
  });

  bot.on("text", async (ctx) => {
    const text = ctx.message.text.trim();
    if (text.startsWith("/")) {
      return;
    }

    const user = await resolveUser(ctx);
    if (!user) {
      return;
    }

    if (ctx.session.awaitingReport) {
      const target = await userService.getById(ctx.session.awaitingReport.targetId);
      if (target) {
        await moderationService.recordReport({
          reporter: user,
          target,
          chatSessionId: ctx.session.awaitingReport.chatSessionId,
          reason: text.slice(0, 280),
          env,
        });
      }

      ctx.session.awaitingReport = null;
      await endCurrentChat(bot, user, "The chat has been ended.");
      await ctx.reply("Report submitted. The chat has been closed.", mainMenuKeyboard());
      return;
    }

    if (ctx.session.onboardingStep) {
      const success = await processTextField(ctx, user, ctx.session.onboardingStep, text);
      if (!success) {
        return;
      }

      if (ctx.session.onboardingStep === "age") {
        await continueOnboarding(ctx, "gender");
        return;
      }

      if (ctx.session.onboardingStep === "location") {
        await continueOnboarding(ctx, "interests");
        return;
      }

      if (ctx.session.onboardingStep === "interests") {
        await continueOnboarding(ctx, "bio");
        return;
      }

      if (ctx.session.onboardingStep === "bio") {
        ctx.session.onboardingStep = null;
        await ctx.reply("Profile saved. You can now use the bot.", mainMenuKeyboard());
        await replyWithProfileCard(ctx, user);
        return;
      }
    }

    if (ctx.session.editingField && usesTextInput(ctx.session.editingField)) {
      const success = await processTextField(ctx, user, ctx.session.editingField, text);
      if (!success) {
        return;
      }

      ctx.session.editingField = null;
      await ctx.reply("Profile updated.", mainMenuKeyboard());
      await replyWithProfileCard(ctx, user);
      return;
    }

    if (text === MAIN_MENU.RANDOM_CHAT) {
      await showRandomChatOptions(ctx, user);
      return;
    }

    if (text === MAIN_MENU.FIND_MATCH) {
      await showDatingCandidate(ctx, user, bot, env);
      return;
    }

    if (text === MAIN_MENU.PROFILE) {
      await showProfile(ctx, user);
      return;
    }

    const activeChat = await chatService.getActiveChatForUser(user._id);
    if (activeChat) {
      const partner = await chatService.getPartner(activeChat, user._id);
      if (!partner) {
        await ctx.reply("Partner not found.", mainMenuKeyboard());
        return;
      }

      await ctx.telegram.copyMessage(partner.telegramId, ctx.chat.id, ctx.message.message_id);
      return;
    }

    await showDashboardMenu(ctx, user);
  });

  bot.catch(async (error, ctx) => {
    console.error("Telegram bot error:", error);
    if (ctx?.reply) {
      await ctx.reply("Something went wrong. Try again.", mainMenuKeyboard()).catch(() => null);
    }
  });

  return bot;
};
