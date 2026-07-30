import { useQuery } from '@tanstack/react-query';

import { apiRequest } from '../api/client.js';

export function MarksReviewPage() {
  const query = useQuery({
    queryKey: ['marks-review'],
    queryFn: () => apiRequest('/marks'),
  });
  const marks = query.data?.data?.marks ?? [];

  return (
    <section className="panel">
      <p className="eyebrow">Academics</p>
      <h2>Marks review</h2>
      {query.isLoading ? <p aria-live="polite">Loading marks...</p> : null}
      {query.isError ? <p role="alert">Marks could not be loaded.</p> : null}
      <div className="responsive-records" aria-label="Marks review">
        {marks.map((mark) => (
          <article className="record-card" key={mark.id}>
            <h3>{mark.studentId?.firstName ?? mark.studentId}</h3>
            <dl className="compact-list">
              <div>
                <dt>Status</dt>
                <dd>{mark.status}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{mark.calculation.total}</dd>
              </div>
              <div>
                <dt>Grade</dt>
                <dd>{mark.calculation.grade}</dd>
              </div>
              <div>
                <dt>Remark</dt>
                <dd>{mark.calculation.remark}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
