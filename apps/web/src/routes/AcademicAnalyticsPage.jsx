import { useQuery } from '@tanstack/react-query';

import { apiRequest } from '../api/client.js';

export function AcademicAnalyticsPage() {
  const query = useQuery({
    queryKey: ['academic-analytics'],
    queryFn: () => apiRequest('/academic-analytics'),
  });
  const analytics = query.data?.data?.analytics;

  return (
    <section className="panel">
      <p className="eyebrow">Academic analytics</p>
      <h2>Result analytics</h2>
      {query.isLoading ? <p aria-live="polite">Loading academic analytics...</p> : null}
      {query.isError ? <p role="alert">Academic analytics could not be loaded.</p> : null}
      {analytics ? (
        <>
          <dl className="summary-list">
            <div>
              <dt>Class average</dt>
              <dd>{analytics.classAverage}</dd>
            </div>
            <div>
              <dt>Pass rate</dt>
              <dd>{analytics.passRate}%</dd>
            </div>
            <div>
              <dt>Students at risk</dt>
              <dd>{analytics.studentsAtRisk?.length ?? 0}</dd>
            </div>
          </dl>
          <div className="responsive-records" aria-label="Subject performance">
            {(analytics.subjectPerformance ?? []).map((subject) => (
              <article className="record-card" key={subject.subjectName}>
                <h3>{subject.subjectName}</h3>
                <p>{subject.average}</p>
              </article>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
