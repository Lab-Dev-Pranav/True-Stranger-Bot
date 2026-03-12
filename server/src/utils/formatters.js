export const buildDisplayName = (telegramUser) => {
  const name = [telegramUser.first_name, telegramUser.last_name].filter(Boolean).join(" ").trim();
  return name || telegramUser.username || `User ${telegramUser.id}`;
};

export const normalizeInterests = (value) =>
  value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 8);

export const overlapScore = (left = [], right = []) => {
  const leftSet = new Set(left.map((item) => item.toLowerCase()));
  return right.reduce((score, item) => (leftSet.has(item.toLowerCase()) ? score + 1 : score), 0);
};

export const verificationLabel = (status) => {
  switch (status) {
    case "verified":
      return "Verified";
    case "pending":
      return "Pending";
    case "rejected":
      return "Rejected";
    case "unavailable":
      return "Provider unavailable";
    default:
      return "Not verified";
  }
};

export const formatProfileCard = (profile) =>
  [
    `Profile: ${profile.displayName}`,
    profile.age ? `Age: ${profile.age}` : null,
    profile.gender ? `Gender: ${profile.gender}` : null,
    profile.location ? `Location: ${profile.location}` : null,
    profile.interests?.length ? `Interests: ${profile.interests.join(", ")}` : null,
    profile.bio ? `Bio: ${profile.bio}` : null,
    `Verification: ${verificationLabel(profile.verificationStatus)}`,
    typeof profile.reputation === "number" ? `Reputation: ${profile.reputation}` : null,
  ]
    .filter(Boolean)
    .join("\n");

export const formatAnonymousProfileCard = (profile) =>
  [
    "Partner Matched 🎉",
    profile.age ? `Age: ${profile.age}` : null,
    profile.gender ? `Gender: ${profile.gender}` : null,
    profile.location ? `Location: ${profile.location}` : null,
    profile.interests?.length ? `Interests: ${profile.interests.join(", ")}` : null,
    profile.bio ? `Bio: ${profile.bio}` : null,
    `Verification: ${verificationLabel(profile.verificationStatus)}`,
  ]
    .filter(Boolean)
    .join("\n");

export const formatRandomChatIntro = () =>
  [
    "Random Chat",
    "",
    "Anonymous",
    "Instant connect",
    "",
    "/next to skip",
    "/report",
    "/block",
    "/end",
  ].join("\n");

export const canonicalMatchPair = (left, right) =>
  [left.toString(), right.toString()].sort((a, b) => a.localeCompare(b));