export const ActivityPanel = ({ title, subtitle, items, emptyMessage, renderItem }) => (
  <section className="panel activity-panel">
    <div className="panel-header">
      <h2>{title}</h2>
      <span>{subtitle}</span>
    </div>

    {items?.length ? (
      <div className="activity-list">
        {items.map((item) => (
          <article className="activity-row" key={item.id}>
            {renderItem(item)}
          </article>
        ))}
      </div>
    ) : (
      <div className="empty-state compact-empty">
        <p>{emptyMessage}</p>
      </div>
    )}
  </section>
);
