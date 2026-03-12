export const ReportTable = ({ reports }) => {
  if (!reports?.length) {
    return (
      <div className="panel empty-state">
        <h3>Recent reports</h3>
        <p>No reports yet.</p>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h3>Recent reports</h3>
        <span>Latest moderation signals</span>
      </div>
      <div className="report-list">
        {reports.map((report) => (
          <article className="report-row" key={report.id}>
            <div>
              <strong>{report.reason}</strong>
              <p>
                {report.reporter} reported {report.target}
              </p>
            </div>
            <time dateTime={report.createdAt}>
              {new Date(report.createdAt).toLocaleString()}
            </time>
          </article>
        ))}
      </div>
    </div>
  );
};

