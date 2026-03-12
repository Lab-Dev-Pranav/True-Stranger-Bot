import { Markup } from "telegraf";
import { EDITABLE_FIELDS, GENDERS, GENDER_PREFERENCES, MAIN_MENU } from "../utils/constants.js";

export const mainMenuKeyboard = () =>
  Markup.keyboard([[MAIN_MENU.RANDOM_CHAT, MAIN_MENU.FIND_MATCH], [MAIN_MENU.PROFILE]]).resize();

export const genderKeyboard = (prefix) =>
  Markup.inlineKeyboard(
    GENDERS.map((gender) => Markup.button.callback(capitalize(gender), `${prefix}:${gender}`)),
    { columns: 3 },
  );

export const preferenceKeyboard = (prefix) =>
  Markup.inlineKeyboard(
    GENDER_PREFERENCES.map((preference) =>
      Markup.button.callback(capitalize(preference), `${prefix}:${preference}`),
    ),
    { columns: 2 },
  );

export const randomPreferenceKeyboard = () => preferenceKeyboard("random:pref");

export const profileActionsKeyboard = () =>
  Markup.inlineKeyboard(
    [
      [Markup.button.callback("Verify Gender", "profile:verify")],
      [
        Markup.button.callback("Edit Age", "profile:edit:age"),
        Markup.button.callback("Edit Preference", "profile:edit:preference"),
      ],
      [
        Markup.button.callback("Edit Location", "profile:edit:location"),
        Markup.button.callback("Edit Interests", "profile:edit:interests"),
      ],
      [
        Markup.button.callback("Edit Bio", "profile:edit:bio"),
      ],
    ],
    { columns: 2 },
  );

export const datingBrowseKeyboard = (candidateId) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback("Chat", `dating:chat:${candidateId}`),
      Markup.button.callback("Skip", `dating:skip:${candidateId}`),
    ],
  ]);

export const matchChatKeyboard = (matchId) =>
  Markup.inlineKeyboard([[Markup.button.callback("Chat", `matchchat:${matchId}`)]]);

export const usesTextInput = (field) => ["age", "location", "interests", "bio"].includes(field);

export const isEditableField = (field) => EDITABLE_FIELDS.includes(field);

const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1);
