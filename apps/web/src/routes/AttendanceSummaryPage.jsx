import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { apiRequest } from '../api/client.js';
import { FormField } from '../components/FormField.jsx';

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function AttendanceSummaryPage() {
  const [date, setDate] = useState(today());
  const [termId, setTermId] = useState('');
  const query = useQuery({
    queryKey: ['attendance-summary', date, termId],
    queryFn: () =>
      apiRequest(`/attendance/summary?${termId ? `termId=${termId}` : `date=${date}`}`),
  });
  const summary = query.data?.data?.summary;

  return (
    <section className="panel">
      <p className="eyebrow">Attendance</p>
      <h2>Attendance summaries</h2>
      <div className="stack-form">
        <FormField
          id="summaryDate"
          label="Daily date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <FormField
          id="termId"
          label="Term ID"
          value={termId}
          onChange={(event) => setTermId(event.target.value)}
        />
      </div>
      {query.isLoading ? <p aria-live="polite">Loading attendance summary...</p> : null}
      {query.isError ? <p role="alert">Attendance summary could not be loaded.</p> : null}
      {summary ? (
        <dl className="summary-list">
          <div>
            <dt>Total marks</dt>
            <dd>{summary.total}</dd>
          </div>
          <div>
            <dt>Present</dt>
            <dd>{summary.present}</dd>
          </div>
          <div>
            <dt>Late</dt>
            <dd>{summary.late}</dd>
          </div>
          <div>
            <dt>Absent</dt>
            <dd>{summary.absent}</dd>
          </div>
          <div>
            <dt>Attendance percentage</dt>
            <dd>{summary.attendancePercentage}%</dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
