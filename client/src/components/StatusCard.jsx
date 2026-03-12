export const StatusCard = ({ eyebrow, title, value, tone = "sand" }) => (
  <article className={`status-card tone-${tone}`}>
    <p className="eyebrow">{eyebrow}</p>
    <h3>{value}</h3>
    <p>{title}</p>
  </article>
);

