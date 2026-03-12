import { ActivityPanel } from "./components/ActivityPanel";
import { ReportTable } from "./components/ReportTable";
import { StatusCard } from "./components/StatusCard";
import { useDashboard } from "./hooks/useDashboard";

const featureColumns = [
  {
    title: "Bot Modes",
    items: [
      "Anonymous random chat with /next, /report, /block, and /end",
      "Profile-based direct chat so matched users can talk immediately",
      "Interest-aware ranking so shared topics surface first",
    ],
  },
  {
    title: "Safety Layer",
    items: [
      "Selfie verification hook for AWS Rekognition",
      "Report thresholds for temporary and permanent bans",
      "Hourly chat-start rate limiting to reduce spam",
    ],
  },
];

const formatTime = (value) => (value ? new Date(value).toLocaleString() : "Pending");

const formatVerification = (status) => {
  if (!status) {
    return "Not verified";
  }

  return status.replaceAll("_", " ");
};

export default function App() {
  const { health, summary, loading, error } = useDashboard();
  const metrics = summary?.metrics;
  const live = summary?.live;

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <main className="page">
        <section className="hero panel">
          <div className="hero-copy">
            <p className="badge">{health?.ok ? "Backend online" : "Waiting for backend"}</p>
            <h1>True Strengers control room</h1>
            <p className="hero-text">
              MERN dashboard for the Telegram matchmaking bot. It tracks queue pressure, profile quality,
              moderation load, and match activity from the same backend that drives the bot.
            </p>
          </div>

          <div className="hero-meta">
            <div>
              <span>Bot</span>
              <strong>{health?.botUsername ? `@${health.botUsername}` : "Not available"}</strong>
            </div>
            <div>
              <span>Last sync</span>
              <strong>{health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : "Pending"}</strong>
            </div>
          </div>
        </section>

        {error ? (
          <section className="panel empty-state">
            <h2>Dashboard unavailable</h2>
            <p>{error}</p>
          </section>
        ) : null}

        <section className="metrics-grid">
          <StatusCard eyebrow="Users" title="registered accounts" value={loading ? "..." : metrics?.totalUsers ?? 0} />
          <StatusCard
            eyebrow="Profiles"
            title="completed profiles"
            value={loading ? "..." : metrics?.completeProfiles ?? 0}
            tone="clay"
          />
          <StatusCard
            eyebrow="Trust"
            title="verified profiles"
            value={loading ? "..." : metrics?.verifiedProfiles ?? 0}
            tone="forest"
          />
          <StatusCard
            eyebrow="Queue"
            title="users waiting now"
            value={loading ? "..." : metrics?.waitingQueue ?? 0}
            tone="ink"
          />
          <StatusCard
            eyebrow="Chats"
            title="active conversations"
            value={loading ? "..." : metrics?.activeChats ?? 0}
            tone="sand"
          />
          <StatusCard
            eyebrow="Matches"
            title="profile connections created"
            value={loading ? "..." : metrics?.totalMatches ?? 0}
            tone="clay"
          />
        </section>

        <section className="live-grid">
          <ActivityPanel
            title="Recent users"
            subtitle="Profiles touched by bot activity"
            items={live?.recentUsers}
            emptyMessage="No user activity yet."
            renderItem={(user) => (
              <>
                <div>
                  <strong>{user.displayName}</strong>
                  <p>
                    {user.gender} | {user.location}
                  </p>
                  <p>
                    {user.isProfileComplete ? "Profile complete" : "Profile incomplete"} | {formatVerification(user.verificationStatus)}
                  </p>
                </div>
                <time dateTime={user.lastActiveAt}>{formatTime(user.lastActiveAt)}</time>
              </>
            )}
          />

          <ActivityPanel
            title="Waiting queue"
            subtitle="Users currently waiting for random chat"
            items={live?.waitingUsers}
            emptyMessage="No users are waiting in the queue."
            renderItem={(entry) => (
              <>
                <div>
                  <strong>{entry.user.displayName}</strong>
                  <p>
                    {entry.user.gender} | {entry.user.location}
                  </p>
                  <p>
                    Looking for {entry.desiredGender} | {formatVerification(entry.user.verificationStatus)}
                  </p>
                </div>
                <time dateTime={entry.queuedAt}>{formatTime(entry.queuedAt)}</time>
              </>
            )}
          />

          <ActivityPanel
            title="Active chats"
            subtitle="Live conversations from the bot"
            items={live?.activeSessions}
            emptyMessage="No active chats right now."
            renderItem={(session) => (
              <>
                <div>
                  <strong>{session.mode === "random" ? "Random chat" : "Profile chat"}</strong>
                  <p>{session.participants.map((participant) => participant.displayName).join(" <-> ")}</p>
                  <p>{session.participants.map((participant) => participant.location).join(" | ")}</p>
                </div>
                <time dateTime={session.startedAt}>{formatTime(session.startedAt)}</time>
              </>
            )}
          />

          <ActivityPanel
            title="Recent connections"
            subtitle="Latest profile chat pairings"
            items={live?.recentMatches}
            emptyMessage="No profile connections yet."
            renderItem={(match) => (
              <>
                <div>
                  <strong>
                    {match.userA.displayName}
                    {" <-> "}
                    {match.userB.displayName}
                  </strong>
                  <p>
                    {match.userA.location} | {match.userB.location}
                  </p>
                  <p>{match.createdFrom} flow</p>
                </div>
                <time dateTime={match.createdAt}>{formatTime(match.createdAt)}</time>
              </>
            )}
          />
        </section>

        <section className="content-grid">
          <div className="stack">
            <div className="panel">
              <div className="panel-header">
                <h2>Platform design</h2>
                <span>How the product is split</span>
              </div>
              <div className="feature-columns">
                {featureColumns.map((column) => (
                  <article className="feature-card" key={column.title}>
                    <h3>{column.title}</h3>
                    <ul>
                      {column.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>

            <div className="panel moderation-panel">
              <div className="panel-header">
                <h2>Moderation pressure</h2>
                <span>Live trust indicators</span>
              </div>
              <div className="moderation-stats">
                <div>
                  <span>Open reports</span>
                  <strong>{loading ? "..." : metrics?.openReports ?? 0}</strong>
                </div>
                <div>
                  <span>Temporary bans</span>
                  <strong>{loading ? "..." : metrics?.temporaryBans ?? 0}</strong>
                </div>
                <div>
                  <span>Permanent bans</span>
                  <strong>{loading ? "..." : metrics?.permanentBans ?? 0}</strong>
                </div>
              </div>
            </div>
          </div>

          <ReportTable reports={summary?.recentReports} />
        </section>
      </main>
    </div>
  );
}
