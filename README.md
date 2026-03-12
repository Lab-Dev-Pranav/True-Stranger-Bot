# True Strengers

MERN-based Telegram matchmaking platform with:

- Telegram bot backend for onboarding, random chat, dating-mode swipes, moderation, and verification
- Express + MongoDB API for stats and dashboard data
- React frontend dashboard for monitoring the system

## Structure

```text
.
├── client   # React dashboard
└── server   # Express API + Telegram bot + MongoDB models
```

## Core Features

- Two bot modes: anonymous random chat and profile-based find match
- User profile onboarding with age, gender, location, interests, and bio
- Optional selfie-based gender verification via AWS Rekognition
- Random queue matching with preference and shared-interest scoring
- Random re-match cooldown to avoid reconnecting the same pair immediately
- Swipe-based dating mode with mutual matches
- `/next`, `/end`, `/report`, `/block`
- Report-driven temporary and permanent bans
- MERN dashboard endpoints and React status UI

## Run Locally

1. Install dependencies:

```bash
npm install
```

2. Create environment files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

3. Start the backend:

```bash
npm run dev:server
```

4. Start the React frontend:

```bash
npm run dev:client
```

## Notes

- The bot is the main user experience.
- The React app is a companion dashboard for operations and future web expansion.
- Verification stays disabled until AWS credentials and `VERIFICATION_PROVIDER=aws-rekognition` are configured.
- `RANDOM_REMATCH_COOLDOWN_MINUTES` controls how long two users are kept apart after a random chat ends.
