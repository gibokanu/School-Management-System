import { useQuery } from '@tanstack/react-query';

import { apiRequest } from '../api/client.js';
import { Button } from '../components/Button.jsx';

export function StudentRecordsPage() {
  const query = useQuery({
    queryKey: ['student-records'],
    queryFn: () => apiRequest('/students'),
  });
  const students = query.data?.data?.students ?? [];

  return (
    <section className="panel">
      <p className="eyebrow">People</p>
      <h2>Student records</h2>
      {query.isLoading ? <p aria-live="polite">Loading student records...</p> : null}
      {query.isError ? (
        <div role="alert">
          <p>Student records could not be loaded.</p>
          <Button type="button" onClick={() => query.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}
      <div className="responsive-records" aria-label="Student records">
        {!query.isLoading && students.length === 0 ? <p>No students admitted yet.</p> : null}
        {students.map((student) => (
          <article className="record-card" key={student.id}>
            <h3>
              {student.firstName} {student.lastName}
            </h3>
            <dl className="compact-list">
              <div>
                <dt>Admission</dt>
                <dd>{student.admissionNumber}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{student.status}</dd>
              </div>
              {student.house ? (
                <div>
                  <dt>House</dt>
                  <dd>{student.house} House</dd>
                </div>
              ) : null}
              <div>
                <dt>Guardians</dt>
                <dd>{student.guardianIds?.length ?? 0}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
